'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { generateMaze } from '@/lib/maze/generator';
import { MazeData, PlayerState } from '@/types/game';
import { usePlayer } from '@/hooks/usePlayer';
import { MazeGrid } from './MazeGrid';
import { TouchControls } from '@/components/ui/TouchControls';
import { soundManager } from '@/lib/audio';
import { GameService } from '@/lib/gameService';

interface GameViewportProps {
    initialLevel?: number;
    difficulty: 'easy' | 'medium' | 'hard';
    roomId?: string | null;
    playerId?: string;
    isHost?: boolean;
    onLevelComplete: (nextLevel: number) => void;
    onExitCallback?: () => void;
}

export function GameViewport({
    initialLevel = 1,
    difficulty,
    roomId,
    playerId,
    isHost = true,
    onLevelComplete,
    onExitCallback
}: GameViewportProps) {
    const [level, setLevel] = useState(initialLevel);
    const [maze, setMaze] = useState<MazeData | null>(null);
    const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
    const [otherPlayer, setOtherPlayer] = useState<{ x: number, y: number, level?: number } | null>(null);

    // Difficulty scaling
    const getDimensions = useCallback((lvl: number, diff: 'easy' | 'medium' | 'hard') => {
        let base = 15;
        let growth = 2;

        if (diff === 'medium') { base = 25; growth = 4; }
        if (diff === 'hard') { base = 35; growth = 6; }

        const size = base + (lvl - 1) * growth;
        return { w: size, h: size };
    }, []);

    // Initial Setup (Gen or Sub)
    // Track server state to coordinate level transitions
    const serverState = useRef<{ level: number, mazeData: string | null }>({ level: 1, mazeData: null });
    const rematchState = useRef<{ requesterId: string, status: 'pending' | 'rejected' } | undefined>(undefined);
    // Force re-render on rematch update
    const [rematchUpdate, setRematchUpdate] = useState(0);

    // Initial Setup (Gen or Sub)
    useEffect(() => {
        if (roomId && playerId) {
            console.log("Subscribing to room", roomId);
            const unsub = GameService.subscribeToRoom(roomId, (data) => {
                // Update Ref with latest server info
                serverState.current = {
                    level: data.level,
                    mazeData: data.mazeData
                };

                // Sync Maze for ALL levels if server matches our level
                // This ensures if we joined late or generated differently, we snap to server.
                if (data.mazeData && data.level === level) {
                    setMaze(prev => {
                        if (!prev) return JSON.parse(data.mazeData);

                        // Deep check to prevent unnecessary ref updates (which reset player)
                        if (JSON.stringify(prev) === data.mazeData) {
                            return prev;
                        }

                        // Server has a authoritative maze that differs from ours -> Sync.
                        console.log("Syncing maze from server...");
                        return JSON.parse(data.mazeData);
                    });
                }

                const otherId = data.hostId === playerId ? data.guestId : data.hostId;
                if (otherId && data.players[otherId]) {
                    const newData = data.players[otherId];
                    setOtherPlayer(prev => {
                        if (!prev) return newData;
                        // Simple equality check to avoid re-renders if data hasn't effectively changed
                        if (prev.x === newData.x && prev.y === newData.y && prev.level === newData.level) {
                            return prev;
                        }
                        return newData;
                    });
                }
                // Check for Game Over
                if (data.status === 'finished' && data.winnerId) {
                    if (data.winnerId === playerId) {
                        setGameStatus('won');
                    } else {
                        setGameStatus('lost');
                    }
                }

                // Track Rematch
                if (data.rematch) {
                    rematchState.current = data.rematch;
                    setRematchUpdate(prev => prev + 1);
                } else if (rematchState.current) {
                    // Rematch cleared (game started)
                    rematchState.current = undefined;
                    setRematchUpdate(prev => prev + 1);
                }

                // Handle Game Reset (Rematch Accepted)
                // Reset if server is playing and we are finished (won/lost) OR if server forces Level 1 while we are deeper
                if (data.status === 'playing' && (gameStatus === 'won' || gameStatus === 'lost' || (data.level === 1 && level > 1))) {
                    console.log("Game reset detected!");
                    setGameStatus('playing');
                    setLevel(data.level);
                    if (data.mazeData) setMaze(JSON.parse(data.mazeData));
                }
            });
            return () => unsub();
        } else {
            // Single Player Init
            const { w, h } = getDimensions(level, difficulty);
            const newMaze = generateMaze(w, h);
            setMaze(newMaze);
            setGameStatus('playing');
        }
    }, [roomId, playerId, level, difficulty, getDimensions, gameStatus]);

    // Single Player Level Regen (Level > 1) 
    // Multiplayer handles this in handleLevelComplete/nextLevel
    useEffect(() => {
        if (!roomId && level > 1) {
            const { w, h } = getDimensions(level, difficulty);
            const newMaze = generateMaze(w, h);
            setMaze(newMaze);
            setGameStatus('playing');
        }
    }, [level, roomId, difficulty, getDimensions]);

    const handleLevelComplete = useCallback(async () => {
        if (gameStatus === 'won' || gameStatus === 'lost') return;

        if (level >= 3) {
            soundManager.playWin();
            setGameStatus('won');
            if (roomId && playerId) {
                await GameService.endGame(roomId, playerId);
            }
        } else {
            soundManager.playPortalHum();

            const nextLvl = level + 1;

            if (roomId) {
                // Multiplayer Sync Logic
                // Check if server already has the next level
                if (serverState.current.level >= nextLvl && serverState.current.mazeData) {
                    console.log("Using existing server maze for level", nextLvl);
                    const serverMaze = JSON.parse(serverState.current.mazeData);
                    setMaze(serverMaze);
                    setLevel(nextLvl);
                    // We must notify server we are now at this level (position update handles this usually, but explicit level set is good)
                } else {
                    // We are the first! Generate and Upload.
                    console.log("First to level", nextLvl, "- Generating...");
                    const { w, h } = getDimensions(nextLvl, difficulty);
                    const newMaze = generateMaze(w, h);

                    // Optimistic update
                    setMaze(newMaze);
                    setLevel(nextLvl);

                    await GameService.nextLevel(roomId, nextLvl, newMaze);
                }
            } else {
                // Single Player
                setLevel(nextLvl);
            }
        }
    }, [gameStatus, level, roomId, difficulty, getDimensions]);

    // Determine Spawn: Host TL, Guest BR.
    const startPos = useMemo(() => {
        return maze ? (isHost ? { x: 1, y: 1 } : { x: maze.width - 2, y: maze.height - 2 }) : undefined;
    }, [maze, isHost]);

    const { player, move } = usePlayer({
        maze,
        startPosition: startPos,
        onReachEnd: handleLevelComplete,
        isActive: gameStatus === 'playing'
    });

    const handleMove = (dx: number, dy: number) => {
        move(dx, dy);
        soundManager.playClick();
    };

    // Sync Position with Level
    useEffect(() => {
        if (roomId && playerId) {
            GameService.updatePosition(roomId, playerId, player.x, player.y, level);
        }
    }, [player.x, player.y, roomId, playerId, level]);

    const allPlayers = [player];
    // Only show other player if same level
    if (otherPlayer && (typeof otherPlayer.level === 'undefined' || otherPlayer.level === level)) {
        allPlayers.push({ id: 'other', x: otherPlayer.x, y: otherPlayer.y, color: '#ff0000' } as any);
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white font-mono p-4 animate-in fade-in duration-1000">
            {/* Ghost Indicator */}
            {otherPlayer?.level && otherPlayer.level > level && (
                <div className="absolute top-4 right-4 text-xs text-red-500 animate-pulse bg-black/50 px-2 py-1 border border-red-900 rounded z-50">
                    VOID SIGNAL: DEPTH {otherPlayer.level}
                </div>
            )}

            <div className="w-full max-w-4xl flex justify-between items-end mb-8 px-4 border-b border-white/20 pb-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-widest uppercase">VoidMaze</h1>
                    <div className="flex gap-6 text-xs text-zinc-500 mt-1 uppercase tracking-wider">
                        <span>Depth: {level}</span>
                        <span>Mode: {difficulty} {roomId ? (isHost ? '(HOST)' : '(GUEST)') : ''}</span>
                    </div>
                </div>
                <div className="flex gap-4 items-center">
                    {roomId && (
                        <div className="text-xs bg-zinc-900 border border-zinc-700 px-2 py-1 tracking-widest">
                            CODE: <span className="text-white font-bold">{roomId}</span>
                        </div>
                    )}
                    <button
                        onClick={onExitCallback}
                        className="text-xs text-zinc-600 hover:text-white uppercase tracking-widest transition-colors"
                    >
                        Exit Simulation
                    </button>
                </div>
            </div>

            {maze ? (
                <div className="relative group">
                    {/* Fog Effect */}
                    <div className="absolute -inset-10 bg-gradient-radial from-transparent via-black/20 to-black pointer-events-none z-10" />

                    <MazeGrid maze={maze} players={allPlayers} />

                    {gameStatus === 'won' && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 backdrop-blur-[2px]">
                            <div className="text-center p-8 border border-white bg-black animate-in fade-in zoom-in duration-300 shadow-[0_0_50px_rgba(255,255,255,0.2)]">
                                <h2 className="text-xl mb-6 tracking-widest uppercase text-green-400">
                                    {roomId ? 'Architect of the Void' : 'Portal Stabilized'}
                                </h2>
                                {level < 3 ? (
                                    <button
                                        onClick={handleLevelComplete}
                                        className="px-8 py-3 bg-white text-black font-bold uppercase tracking-wider hover:bg-zinc-200 transition-colors"
                                    >
                                        Enter Portal
                                    </button>
                                ) : (
                                    <div className="flex flex-col gap-4">
                                        <div className="text-xs text-zinc-400 uppercase tracking-widest mb-4">
                                            Sequence Complete
                                        </div>
                                        {roomId && (
                                            <RematchControls
                                                roomId={roomId}
                                                playerId={playerId!}
                                                rematchState={rematchState.current}
                                                onReset={() => {
                                                    // Trigger reset if needed, though subscription handles it
                                                }}
                                                onExit={onExitCallback || (() => { })}
                                            />
                                        )}
                                        {!roomId && (
                                            <button
                                                onClick={onExitCallback}
                                                className="px-8 py-3 bg-white text-black font-bold uppercase tracking-wider hover:bg-zinc-200 transition-colors"
                                            >
                                                Exit Simulation
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {gameStatus === 'lost' && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/90 backdrop-blur-[4px]">
                            <div className="text-center p-8 border border-red-900 bg-black animate-in fade-in zoom-in duration-300 shadow-[0_0_50px_rgba(255,0,0,0.1)]">
                                <h2 className="text-xl mb-6 tracking-widest uppercase text-red-600">
                                    Void Consumed You
                                </h2>
                                <div className="text-xs text-zinc-500 uppercase tracking-widest mb-4">
                                    Another Entity Escaped
                                </div>
                                {roomId ? (
                                    <RematchControls
                                        roomId={roomId}
                                        playerId={playerId!}
                                        rematchState={rematchState.current}
                                        onReset={() => { }}
                                        onExit={onExitCallback || (() => { })}
                                    />
                                ) : (
                                    <button
                                        onClick={onExitCallback}
                                        className="px-8 py-3 bg-zinc-900 border border-zinc-700 text-white font-bold uppercase tracking-wider hover:bg-zinc-800 transition-colors"
                                    >
                                        Exit Simulation
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="animate-pulse text-zinc-500 text-sm tracking-widest uppercase">
                    {roomId ? 'Synchronizing Void...' : 'Constructing Layout...'}
                </div>
            )}

            <div className="mt-12 text-[10px] text-zinc-700 uppercase tracking-[0.2em]">
                Move: WASD / Arrows • Objective: Center
            </div>

            {gameStatus === 'playing' && <TouchControls onMove={handleMove} />}
        </div>
    );
}

function RematchControls({ roomId, playerId, rematchState, onReset, onExit }: {
    roomId: string,
    playerId: string,
    rematchState?: { requesterId: string, status: 'pending' | 'rejected' },
    onReset: () => void,
    onExit: () => void
}) {
    const [loading, setLoading] = useState(false);

    const handleInvite = async () => {
        setLoading(true);
        await GameService.requestRematch(roomId, playerId);
    };

    const handleAccept = async () => {
        setLoading(true);
        // Gen new maze
        const newMaze = generateMaze(15, 15);
        await GameService.acceptRematch(roomId, newMaze);
        onReset();
    };

    const handleReject = async () => {
        setLoading(true);
        await GameService.rejectRematch(roomId);
        onExit();
    };

    if (!rematchState) {
        return (
            <div className="flex gap-4 justify-center">
                <button
                    onClick={onExit}
                    className="px-6 py-2 border border-zinc-700 hover:bg-zinc-800 text-white uppercase tracking-wider text-xs"
                >
                    Exit
                </button>
                <button
                    onClick={handleInvite}
                    disabled={loading}
                    className="px-6 py-2 bg-white text-black font-bold uppercase tracking-wider hover:bg-zinc-200 transition-colors text-xs"
                >
                    {loading ? 'Sending...' : 'Rematch?'}
                </button>
            </div>
        );
    }

    if (rematchState.status === 'pending') {
        if (rematchState.requesterId === playerId) {
            return (
                <div className="text-zinc-500 text-xs animate-pulse uppercase tracking-widest">
                    Waiting for opponent...
                </div>
            );
        } else {
            return (
                <div className="flex flex-col gap-2 items-center bg-zinc-900 p-4 border border-zinc-700">
                    <div className="text-xs text-white uppercase tracking-widest mb-2">
                        Rematch Invitation
                    </div>
                    <div className="flex gap-4">
                        <button
                            onClick={handleReject}
                            className="px-4 py-2 border border-red-900 text-red-500 hover:bg-red-900/20 uppercase tracking-wider text-xs"
                        >
                            Reject
                        </button>
                        <button
                            onClick={handleAccept}
                            className="px-4 py-2 bg-white text-black font-bold uppercase tracking-wider hover:bg-zinc-200 text-xs"
                        >
                            Accept
                        </button>
                    </div>
                </div>
            );
        }
    }

    if (rematchState.status === 'rejected') {
        if (rematchState.requesterId === playerId) {
            return (
                <div className="flex flex-col gap-2 items-center">
                    <div className="text-red-500 text-xs uppercase tracking-widest font-bold">
                        The coward rejected your invitation
                    </div>
                    <button
                        onClick={onExit}
                        className="mt-2 px-6 py-2 border border-zinc-700 hover:bg-zinc-800 text-white uppercase tracking-wider text-xs"
                    >
                        Return to Base
                    </button>
                </div>
            );
        } else {
            // Rejecter logic (should have exited, but if lingered)
            return (
                <button
                    onClick={onExit}
                    className="px-6 py-2 border border-zinc-700 hover:bg-zinc-800 text-white uppercase tracking-wider text-xs"
                >
                    Exit
                </button>
            );
        }
    }

    return null;
}
