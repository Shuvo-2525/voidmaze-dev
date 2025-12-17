'use client';

import React, { useEffect } from 'react';
import { Button } from './Button';

interface LevelTransitionProps {
    level: number;
    onContinue: () => void;
}

export function LevelTransition({ level, onContinue }: LevelTransitionProps) {
    // Auto-continue listener for "Any Key"
    useEffect(() => {
        const handleKeyDown = () => {
            onContinue();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onContinue]);

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center text-white animate-in zoom-in-95 duration-500">
            <div className="space-y-8 text-center">
                <div className="space-y-2">
                    <h2 className="text-4xl font-bold tracking-tighter">DEPTH {level}</h2>
                    <div className="h-px w-32 bg-white/20 mx-auto" />
                </div>

                <div className="text-zinc-500 text-sm tracking-widest uppercase animate-pulse">
                    Signal Stabilized
                </div>

                <div className="pt-8">
                    <Button variant="outline" onClick={onContinue} className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
                        Descend Further
                    </Button>
                    <p className="mt-4 text-[10px] text-zinc-700">Press any key</p>
                </div>
            </div>
        </div>
    );
}
