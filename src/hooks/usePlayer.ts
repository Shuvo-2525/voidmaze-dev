'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { MazeData, PlayerState } from '@/types/game';

interface UsePlayerProps {
    maze: MazeData | null;
    startPosition?: { x: number; y: number };
    onReachEnd?: () => void;
    isActive?: boolean;
}

export function usePlayer({ maze, startPosition, onReachEnd, isActive = true }: UsePlayerProps) {
    const [player, setPlayer] = useState<PlayerState>({
        id: 'local-player',
        x: 1,
        y: 1,
        color: '#ffffff', // White player
    });

    const move = useCallback((dx: number, dy: number) => {
        if (!isActive) return; // Block movement if inactive

        setPlayer(prev => {
            if (!maze) return prev;
            const nextX = prev.x + dx;
            const nextY = prev.y + dy;

            // Collision Check
            if (
                nextY >= 0 && nextY < maze.height &&
                nextX >= 0 && nextX < maze.width &&
                maze.grid[nextY][nextX].type !== 'wall'
            ) {
                // Check Win
                if (nextX === maze.end.x && nextY === maze.end.y) {
                    if (onReachEnd) onReachEnd();
                }
                return { ...prev, x: nextX, y: nextY };
            }
            return prev;
        });
    }, [maze, onReachEnd, isActive]);

    const initializedMazeRef = useRef<MazeData | null>(null);

    useEffect(() => {
        if (maze && initializedMazeRef.current !== maze) {
            initializedMazeRef.current = maze;
            if (startPosition) {
                setPlayer((p) => ({ ...p, x: startPosition.x, y: startPosition.y }));
            } else {
                setPlayer((p) => ({ ...p, x: maze.start.x, y: maze.start.y }));
            }
        }
    }, [maze, startPosition]);

    useEffect(() => {
        if (!isActive) return; // Don't listen to keys if inactive

        const handleKeyDown = (e: KeyboardEvent) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            switch (e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    move(0, -1);
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    move(0, 1);
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    move(-1, 0);
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    move(1, 0);
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [move, isActive]);

    return { player, move };
}
