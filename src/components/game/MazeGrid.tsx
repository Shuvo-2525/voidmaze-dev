import React from 'react';
import { MazeData, PlayerState } from '@/types/game';
import { cn } from '@/lib/utils'; // Assuming shadcn-like util or I will create one

interface MazeGridProps {
    maze: MazeData;
    players: PlayerState[];
}

export function MazeGrid({ maze, players }: MazeGridProps) {
    // We can use CSS Grid or just simple divs.
    // Given "Minimalist B&W", let's use a container with relative positioning for players
    // and a grid for the maze.

    return (
        <div
            className="relative bg-black border-4 border-white"
            style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${maze.width}, 1fr)`,
                width: 'fit-content',
                height: 'fit-content',
            }}
        >
            {maze.grid.map((row, y) =>
                row.map((cell, x) => {
                    let bgClass = 'bg-zinc-800'; // wall (visible structure)
                    if (cell.type !== 'wall') bgClass = 'bg-black'; // path (void/floor)
                    if (cell.type === 'start') bgClass = 'bg-zinc-900';
                    if (cell.type === 'end') bgClass = 'bg-white animate-pulse shadow-[0_0_15px_rgba(255,255,255,0.8)]'; // Portal

                    return (
                        <div
                            key={`${x}-${y}`}
                            className={`w-6 h-6 ${bgClass}`}
                        // Optional: Add borders for debug or style
                        />
                    );
                })
            )}

            {/* Render Players */}
            {players.map((p) => (
                <div
                    key={p.id}
                    className="absolute w-4 h-4 rounded-full transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                    style={{
                        backgroundColor: p.color,
                        left: `calc(${p.x} * 1.5rem + 0.25rem)`, // 1.5rem = w-6 (24px). 0.25rem puts it in center (4px padding) of 24px box (16px player)
                        top: `calc(${p.y} * 1.5rem + 0.25rem)`,
                    }}
                />
            ))}
        </div>
    );
}
