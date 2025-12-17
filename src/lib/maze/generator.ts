import { Cell, Grid, MazeData } from '@/types/game';

const DIRECTIONS = [
    { x: 0, y: -2 }, // Up
    { x: 2, y: 0 },  // Right
    { x: 0, y: 2 },  // Down
    { x: -2, y: 0 }, // Left
];

export function generateMaze(width: number, height: number): MazeData {
    // Ensure odd dimensions for the algorithm to work with walls
    const finalWidth = width % 2 === 0 ? width + 1 : width;
    const finalHeight = height % 2 === 0 ? height + 1 : height;

    // Initialize grid with walls
    const grid: Grid = Array.from({ length: finalHeight }, (_, y) =>
        Array.from({ length: finalWidth }, (_, x) => ({
            x,
            y,
            type: 'wall',
            visited: false,
        }))
    );

    // Start from top-left (1, 1) ensuring it's a valid cell inside walls
    const startX = 1;
    const startY = 1;

    // Recursive Backtracking
    const stack: { x: number; y: number }[] = [];
    grid[startY][startX].type = 'path';
    grid[startY][startX].visited = true;
    stack.push({ x: startX, y: startY });

    while (stack.length > 0) {
        const current = stack[stack.length - 1];
        const neighbors = [];

        for (const dir of DIRECTIONS) {
            const nx = current.x + dir.x;
            const ny = current.y + dir.y;

            if (
                nx > 0 && nx < finalWidth - 1 &&
                ny > 0 && ny < finalHeight - 1 &&
                !grid[ny][nx].visited
            ) {
                neighbors.push({ x: nx, y: ny, dx: dir.x / 2, dy: dir.y / 2 });
            }
        }

        if (neighbors.length > 0) {
            // Pick random neighbor
            const chosen = neighbors[Math.floor(Math.random() * neighbors.length)];

            // Remove wall between
            grid[current.y + chosen.dy][current.x + chosen.dx].type = 'path';
            grid[current.y + chosen.dy][current.x + chosen.dx].visited = true;

            // Mark neighbor as visited and path
            grid[chosen.y][chosen.x].type = 'path';
            grid[chosen.y][chosen.x].visited = true;

            stack.push({ x: chosen.x, y: chosen.y });
        } else {
            stack.pop();
        }
    }

    // Set Start and End (Center)
    const centerX = Math.floor(finalWidth / 2);
    const centerY = Math.floor(finalHeight / 2);

    // Find nearest path block to center if center is a wall
    let endX = centerX;
    let endY = centerY;

    // Simple search for nearest path if (centerX, centerY) is wall
    // Note: With this algo, (odd, odd) should be a path usually, but let's be safe
    if (grid[endY][endX].type === 'wall') {
        // Spiral or just scan nearby. 
        // Because we use (odd, odd) steps, let's snap to odd coords
        endX = centerX % 2 !== 0 ? centerX : centerX + 1;
        endY = centerY % 2 !== 0 ? centerY : centerY + 1;
        if (endX >= finalWidth) endX = finalWidth - 2;
        if (endY >= finalHeight) endY = finalHeight - 2;
    }

    grid[startY][startX].type = 'start';
    grid[endY][endX].type = 'end';

    return {
        width: finalWidth,
        height: finalHeight,
        grid,
        start: { x: startX, y: startY },
        end: { x: endX, y: endY },
    };
}
