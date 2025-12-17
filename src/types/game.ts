export type CellType = 'wall' | 'path' | 'start' | 'end';

export interface Cell {
  x: number;
  y: number;
  type: CellType;
  visited: boolean;
}

export type Grid = Cell[][];

export interface MazeData {
  width: number;
  height: number;
  grid: Grid;
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface PlayerState {
  id: string;
  x: number; // grid coordinates
  y: number;
  color: string;
}

export type GameStatus = 'waiting' | 'playing' | 'finished';

export interface GameState {
  roomId?: string;
  status: GameStatus;
  level: number;
  difficulty: 'easy' | 'medium' | 'hard';
  maze: MazeData | null;
  players: Record<string, PlayerState>;
}
