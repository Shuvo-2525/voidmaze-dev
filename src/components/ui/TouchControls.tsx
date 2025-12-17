'use client';

import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from './Button';

interface TouchControlsProps {
    onMove: (dx: number, dy: number) => void;
}

export function TouchControls({ onMove }: TouchControlsProps) {
    return (
        <div className="md:hidden fixed bottom-8 right-8 z-50 flex flex-col items-center gap-2 opacity-80">
            <Button
                variant="outline"
                size="md"
                className="w-12 h-12 p-0 rounded-full border-zinc-700 bg-black/50 backdrop-blur-sm"
                onClick={() => onMove(0, -1)}
            >
                <ArrowUp className="w-6 h-6" />
            </Button>
            <div className="flex gap-2">
                <Button
                    variant="outline"
                    size="md"
                    className="w-12 h-12 p-0 rounded-full border-zinc-700 bg-black/50 backdrop-blur-sm"
                    onClick={() => onMove(-1, 0)}
                >
                    <ArrowLeft className="w-6 h-6" />
                </Button>
                <Button
                    variant="outline"
                    size="md"
                    className="w-12 h-12 p-0 rounded-full border-zinc-700 bg-black/50 backdrop-blur-sm"
                    onClick={() => onMove(0, 1)}
                >
                    <ArrowDown className="w-6 h-6" />
                </Button>
                <Button
                    variant="outline"
                    size="md"
                    className="w-12 h-12 p-0 rounded-full border-zinc-700 bg-black/50 backdrop-blur-sm"
                    onClick={() => onMove(1, 0)}
                >
                    <ArrowRight className="w-6 h-6" />
                </Button>
            </div>
        </div>
    );
}
