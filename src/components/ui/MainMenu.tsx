'use client';

import React, { useState } from 'react';
import { Button } from './Button';

interface MainMenuProps {
    onStartGame: (difficulty: 'easy' | 'medium' | 'hard') => void;
    onJoinGame: (code: string) => void;
    onCreateGame: (difficulty: 'easy' | 'medium' | 'hard') => void;
}

export function MainMenu({ onStartGame, onJoinGame, onCreateGame }: MainMenuProps) {
    const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
    const [joinCode, setJoinCode] = useState('');
    const [mode, setMode] = useState<'single' | 'multi'>('single');

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-8 animate-in fade-in duration-700">
            <div className="max-w-md w-full text-center space-y-12">
                {/* Title */}
                <div className="space-y-4">
                    <h1 className="text-6xl font-bold tracking-tighter mix-blend-difference">
                        VOID<span className="text-zinc-500">MAZE</span>
                    </h1>
                    <p className="text-zinc-400 text-sm tracking-[0.3em] uppercase">
                        Co-operative Dimensional Exploration
                    </p>
                </div>

                {/* Mode Toggle */}
                <div className="flex justify-center gap-8 text-xs uppercase tracking-widest text-zinc-600">
                    <button
                        onClick={() => setMode('single')}
                        className={`pb-1 border-b-2 hover:text-white transition-all ${mode === 'single' ? 'border-white text-white' : 'border-transparent'}`}
                    >
                        Single Player
                    </button>
                    <button
                        onClick={() => setMode('multi')}
                        className={`pb-1 border-b-2 hover:text-white transition-all ${mode === 'multi' ? 'border-white text-white' : 'border-transparent'}`}
                    >
                        Co-op Online
                    </button>
                </div>

                {/* Difficulty Selection */}
                <div className="space-y-4">
                    <div className="text-xs uppercase tracking-widest text-zinc-600 mb-4">Select Complexity</div>
                    <div className="flex justify-center gap-4">
                        {(['easy', 'medium', 'hard'] as const).map((d) => (
                            <button
                                key={d}
                                onClick={() => setDifficulty(d)}
                                className={`
                  px-4 py-2 text-sm uppercase tracking-wider border transition-all duration-300
                  ${difficulty === d
                                        ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                                        : 'bg-transparent text-zinc-500 border-zinc-800 hover:border-zinc-500'}
                `}
                            >
                                {d}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Actions */}
                <div className="space-y-4 flex flex-col items-center">
                    {mode === 'single' ? (
                        <Button
                            size="lg"
                            onClick={() => onStartGame(difficulty)}
                            className="w-full max-w-xs group relative overflow-hidden"
                        >
                            <span className="relative z-10">Enter The Void</span>
                            <div className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-300 mix-blend-difference" />
                        </Button>
                    ) : (
                        <div className="w-full max-w-xs space-y-4">
                            <Button
                                size="lg"
                                onClick={() => onCreateGame(difficulty)}
                                className="w-full group relative overflow-hidden"
                            >
                                <span className="relative z-10">Create Room</span>
                                <div className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-300 mix-blend-difference" />
                            </Button>

                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="CODE"
                                    maxLength={6}
                                    value={joinCode}
                                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                    className="bg-black text-white border border-zinc-700 px-4 py-2 w-full text-center tracking-widest uppercase focus:outline-none focus:border-white transition-colors placeholder:text-zinc-800"
                                />
                                <Button variant="outline" onClick={() => onJoinGame(joinCode)} disabled={joinCode.length < 4}>
                                    Join
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="pt-12 text-[10px] text-zinc-800 uppercase tracking-widest">
                    v0.2.0 • Online Systems Active
                </div>
            </div>
        </div>
    );
}
