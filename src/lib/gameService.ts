import { db } from './firebase';
import {
    collection,
    doc,
    setDoc,
    getDoc,
    onSnapshot,
    updateDoc,
    serverTimestamp,
    arrayUnion
} from 'firebase/firestore';
import { MazeData, PlayerState } from '@/types/game';

// Generate 6 digit code
const generateRoomCode = () => Math.floor(100000 + Math.random() * 900000).toString();

export interface RoomData {
    roomId: string;
    hostId: string;
    guestId: string | null;
    difficulty: 'easy' | 'medium' | 'hard';
    status: 'waiting' | 'playing' | 'finished';
    winnerId?: string;
    level: number;
    mazeData: string; // Serialized JSON
    players: Record<string, { x: number; y: number; level?: number; lastSeen: any }>; // Minimal sync data
}

export const GameService = {
    async createRoom(hostId: string, difficulty: 'easy' | 'medium' | 'hard', initialMaze: MazeData): Promise<string> {
        if (!db) throw new Error("Firebase not initialized. Check credentials.");
        const roomId = generateRoomCode();
        const roomRef = doc(db, 'rooms', roomId);

        await setDoc(roomRef, {
            roomId,
            hostId,
            guestId: null,
            difficulty,
            status: 'waiting',
            level: 1,
            mazeData: JSON.stringify(initialMaze),
            players: {
                [hostId]: { x: 1, y: 1, lastSeen: serverTimestamp() }
            }
        });

        return roomId;
    },

    async joinRoom(roomId: string, playerId: string): Promise<{ success: boolean; data?: any; error?: string }> {
        if (!db) return { success: false, error: "Firebase not initialized" };
        const roomRef = doc(db, 'rooms', roomId);
        const snap = await getDoc(roomRef);

        if (!snap.exists()) {
            return { success: false, error: 'Room not found' };
        }

        const data = snap.data();
        if (data.status !== 'waiting' && data.guestId !== playerId) {
            return { success: false, error: 'Room is full or already playing' };
        }

        if (data.guestId === playerId) {
            // Rejoining
            return { success: true, data };
        }

        // Join
        await updateDoc(roomRef, {
            guestId: playerId,
            [`players.${playerId}`]: { x: data.mazeData ? JSON.parse(data.mazeData).width - 2 : 1, y: data.mazeData ? JSON.parse(data.mazeData).height - 2 : 1, lastSeen: serverTimestamp() }
        });

        return { success: true, data: { ...data, guestId: playerId } };
    },

    async startGame(roomId: string) {
        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
            status: 'playing'
        });
    },

    async endGame(roomId: string, winnerId: string) {
        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
            status: 'finished',
            winnerId
        });
    },

    subscribeToRoom(roomId: string, callback: (data: RoomData) => void) {
        return onSnapshot(doc(db, 'rooms', roomId), (doc) => {
            if (doc.exists()) {
                callback(doc.data() as RoomData);
            }
        });
    },

    async updatePosition(roomId: string, playerId: string, x: number, y: number, level: number = 1) {
        const roomRef = doc(db, 'rooms', roomId);
        // Use dot notation to update nested field
        await updateDoc(roomRef, {
            [`players.${playerId}.x`]: x,
            [`players.${playerId}.y`]: y,
            [`players.${playerId}.level`]: level,
            [`players.${playerId}.lastSeen`]: serverTimestamp()
        });
    },

    async nextLevel(roomId: string, nextLevel: number, newMaze: MazeData) {
        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
            level: nextLevel,
            mazeData: JSON.stringify(newMaze),
            // Reset players? or keep them. Let's keep them but client will snap them to start.
        });
    }
};
