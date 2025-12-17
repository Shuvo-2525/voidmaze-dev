'use client';

import { useState } from 'react';
import { GameViewport } from '@/components/game/GameViewport';
import { MainMenu } from '@/components/ui/MainMenu';
import { Lobby } from '@/components/ui/Lobby';
import { LevelTransition } from '@/components/ui/LevelTransition';
import { useAuth } from '@/hooks/useAuth';
import { GameService } from '@/lib/gameService';
import { generateMaze } from '@/lib/maze/generator';

type AppState = 'menu' | 'lobby' | 'playing' | 'transition';

export default function Home() {
  const [appState, setAppState] = useState<AppState>('menu');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [level, setLevel] = useState(1);

  const [roomId, setRoomId] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const { user } = useAuth(); // Milestone 3

  const handleLobbyStart = () => {
    setAppState('playing');
  };

  const startGame = (diff: 'easy' | 'medium' | 'hard') => {
    setDifficulty(diff);
    setLevel(1);
    setRoomId(null); // Single player
    setAppState('playing');
  };

  const handleCreateGame = async (diff: 'easy' | 'medium' | 'hard') => {
    if (!user) return alert("Connecting to server...");
    const { w, h } = { w: 15, h: 15 };
    // Host generates initial maze
    const initialMaze = generateMaze(15 + (diff === 'medium' ? 10 : diff === 'hard' ? 20 : 0), 15 + (diff === 'medium' ? 10 : diff === 'hard' ? 20 : 0));

    try {
      const code = await GameService.createRoom(user.uid, diff, initialMaze);
      setRoomId(code);
      setDifficulty(diff);
      setIsHost(true);
      setAppState('lobby'); // Go to Waiting Room
    } catch (e) {
      console.error(e);
      alert("Failed to create room");
    }
  };

  const handleJoinGame = async (code: string) => {
    if (!user) return alert("Connecting to server...");
    const res = await GameService.joinRoom(code, user.uid);
    if (res.success && res.data) {
      setRoomId(code);
      setDifficulty(res.data.difficulty);
      setIsHost(false);
      setAppState('lobby'); // Guest joins lobby too
    } else {
      alert(res.error || "Join failed");
    }
  };

  const handleLevelComplete = (nextLevel: number) => {
    setAppState('transition');
    setLevel(nextLevel);
  };

  const continueLevel = () => {
    setAppState('playing');
  };

  const exitGame = () => {
    setAppState('menu');
    setLevel(1);
    setRoomId(null);
  };

  return (
    <main className="bg-black min-h-screen text-white overflow-hidden">
      {appState === 'menu' && (
        <MainMenu
          onStartGame={startGame}
          onCreateGame={handleCreateGame}
          onJoinGame={handleJoinGame}
        />
      )}

      {appState === 'lobby' && roomId && (
        <Lobby
          roomId={roomId}
          isHost={isHost}
          onStart={handleLobbyStart}
          onCancel={exitGame}
        />
      )}

      {appState === 'playing' && (
        <GameViewport
          key={`${level}-${roomId}`} // Force remount
          initialLevel={level}
          difficulty={difficulty}
          roomId={roomId}
          playerId={user?.uid}
          isHost={isHost}
          onLevelComplete={handleLevelComplete}
          onExitCallback={exitGame}
        />
      )}

      {appState === 'transition' && (
        <LevelTransition
          level={level}
          onContinue={continueLevel}
        />
      )}
    </main>
  );
}
