import { Button } from './Button';
import { useEffect, useState } from 'react';
import { GameService } from '@/lib/gameService';

interface LobbyProps {
    roomId: string;
    isHost: boolean;
    onStart: () => void;
    onCancel: () => void;
}

export function Lobby({ roomId, isHost, onStart, onCancel }: LobbyProps) {
    const [guestJoined, setGuestJoined] = useState(false);

    useEffect(() => {
        // Subscribe to room updates 
        const unsub = GameService.subscribeToRoom(roomId, (data) => {
            if (data.guestId) {
                setGuestJoined(true);
            } else {
                setGuestJoined(false);
            }

            // If game status becomes 'playing', start the game for everyone
            if (data.status === 'playing') {
                onStart();
            }
        });
        return () => unsub();
    }, [roomId, onStart]);

    const handleStart = async () => {
        if (isHost) {
            await GameService.startGame(roomId);
            // onStart will be triggered by the subscription update above
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-8 animate-in fade-in">
            <div className="max-w-md w-full text-center space-y-12 border border-zinc-800 p-12 bg-zinc-950/50 backdrop-blur-sm">
                <h2 className="text-2xl font-bold tracking-[0.2em] uppercase">Void Chamber</h2>

                <div className="space-y-2">
                    <div className="text-xs uppercase text-zinc-500 tracking-widest">Access Code</div>
                    <div className="text-4xl font-mono font-bold tracking-widest text-white border-b border-white pb-2 inline-block">
                        {roomId}
                    </div>
                </div>

                <div className="flex flex-col items-center gap-4 py-8">
                    <div className="flex gap-8 text-xs uppercase tracking-widest">
                        <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${isHost ? 'bg-white animate-pulse' : 'bg-zinc-600'}`} />
                            {isHost ? 'Host (You)' : 'Host'}
                        </div>
                        <div className={`flex items-center gap-2 transition-colors ${guestJoined ? 'text-white' : 'text-zinc-600'}`}>
                            <div className={`w-2 h-2 rounded-full ${guestJoined ? (!isHost ? 'bg-white animate-pulse' : 'bg-white') : 'bg-zinc-800'}`} />
                            {guestJoined ? (!isHost ? 'Guest (You)' : 'Guest Connected') : 'Waiting for Guest...'}
                        </div>
                    </div>

                    {!guestJoined && (
                        <div className="w-8 h-8 border-2 border-zinc-800 border-t-white rounded-full animate-spin mt-4" />
                    )}
                </div>

                <div className="space-y-4">
                    {isHost ? (
                        <Button
                            size="lg"
                            onClick={handleStart}
                            disabled={!guestJoined}
                            className="w-full"
                        >
                            {guestJoined ? "Initialize Sequence" : "Awaiting Connection"}
                        </Button>
                    ) : (
                        <div className="text-sm text-zinc-500 uppercase tracking-widest animate-pulse">
                            Waiting for Host to Initialize...
                        </div>
                    )}
                    <Button variant="ghost" onClick={onCancel} className="w-full text-zinc-500 hover:text-white">
                        Abort
                    </Button>
                </div>
            </div>
        </div>
    );
}
