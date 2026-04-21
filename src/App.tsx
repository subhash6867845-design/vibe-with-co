/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Music, Gamepad2 } from 'lucide-react';

// --- GAME CONSTANTS ---
const GRID_SIZE = 20;
const TICK_RATE = 150;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIR = { x: 0, y: -1 };

// --- AUDIO CONSTANTS ---
// Reliable open-domain aesthetic synthwave placeholders mimicking AI gen tracks
const TRACKS = [
  { id: 1, title: '"Neon Rain" - AI Genesis', src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: '"Digital Horizon" - Neural Synth', src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: '"Cyber Core" - Algorithm 0x4B', src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

interface Position {
  x: number;
  y: number;
}

interface GameState {
  snake: Position[];
  food: Position;
  score: number;
  gameOver: boolean;
  isRunning: boolean;
}

const generateFood = (snake: Position[]): Position => {
  let newFood: Position;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (!onSnake) break;
  }
  return newFood;
};

export default function App() {
  // --- STATE ---
  const [gameState, setGameState] = useState<GameState>({
    snake: INITIAL_SNAKE,
    food: { x: 5, y: 5 },
    score: 0,
    gameOver: false,
    isRunning: false,
  });

  const dirRef = useRef<Position>(INITIAL_DIR);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.5);

  // --- GAME CONTROLS ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling for keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (!gameState.isRunning) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (dirRef.current.y === 0) dirRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (dirRef.current.y === 0) dirRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (dirRef.current.x === 0) dirRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (dirRef.current.x === 0) dirRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.isRunning]);

  // --- GAME LOOP ---
  useEffect(() => {
    if (!gameState.isRunning || gameState.gameOver) return;

    const interval = setInterval(() => {
      setGameState(prev => {
        if (!prev.isRunning || prev.gameOver) return prev;

        const head = prev.snake[0];
        const newHead = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };

        // Collisions
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE ||
          prev.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
        ) {
          return { ...prev, gameOver: true, isRunning: false };
        }

        const newSnake = [newHead, ...prev.snake];
        let newFood = prev.food;
        let newScore = prev.score;

        if (newHead.x === prev.food.x && newHead.y === prev.food.y) {
          newScore += 10;
          newFood = generateFood(newSnake);
        } else {
          newSnake.pop();
        }

        return {
          ...prev,
          snake: newSnake,
          food: newFood,
          score: newScore,
        };
      });
    }, TICK_RATE);

    return () => clearInterval(interval);
  }, [gameState.isRunning, gameState.gameOver]);

  // --- AUDIO SYNC ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.warn('Audio auto-play restricted:', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex, volume, isMuted]);

  const togglePlay = () => setIsPlaying(p => !p);
  const skipForward = () => setCurrentTrackIndex(i => (i + 1) % TRACKS.length);
  const skipBack = () => setCurrentTrackIndex(i => (i - 1 + TRACKS.length) % TRACKS.length);
  const toggleMute = () => setIsMuted(m => !m);

  const handleGameStart = () => {
    // Unfocus button so spaces/arrows don't trigger it again
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setGameState(prev => ({
      ...prev,
      snake: INITIAL_SNAKE,
      food: generateFood(INITIAL_SNAKE),
      score: 0,
      gameOver: false,
      isRunning: true,
    }));
    dirRef.current = INITIAL_DIR;
    setIsPlaying(true);
  };

  const renderGrid = () => {
    const cells = [];
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const isFood = gameState.food.x === col && gameState.food.y === row;
        const snakeIndex = gameState.snake.findIndex(s => s.x === col && s.y === row);
        const isSnake = snakeIndex !== -1;
        const isHead = snakeIndex === 0;

        let cellClass = "w-full h-full ";
        if (isHead) cellClass += "bg-green-300 neon-box-green rounded-sm z-10 brightness-125";
        else if (isSnake) cellClass += "bg-green-500/90 rounded-sm";
        else if (isFood) cellClass += "bg-magenta-500 neon-box-magenta rounded-full scale-75 animate-pulse";
        else cellClass += "bg-transparent";

        cells.push(
          <div key={`${col}-${row}`} className="border-[0.5px] border-cyan-900/10 flex items-center justify-center p-[0.5px]">
            <div className={cellClass} />
          </div>
        );
      }
    }
    return cells;
  };

  return (
    <div className="min-h-screen bg-[#06060a] text-cyan-400 font-mono flex flex-col items-center justify-start pt-10 pb-8 overflow-hidden relative">
      {/* Background Ambience */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-magenta-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Header */}
      <h1 className="text-5xl font-bold mb-2 tracking-[0.2em] neon-text-cyan flex items-center gap-4 z-10">
        <Gamepad2 size={40} className="text-cyan-400 neon-text-cyan" />
        SYNTH <span className="text-magenta-400 neon-text-magenta">SNAKE</span>
      </h1>
      <p className="text-cyan-500/70 mb-8 uppercase tracking-[0.3em] text-xs font-semibold z-10">
        Cybernetic Grid Runner
      </p>

      {/* Hidden Audio */}
      <audio
        ref={audioRef}
        src={TRACKS[currentTrackIndex].src}
        onEnded={skipForward}
      />

      {/* High Score / Score */}
      <div className="flex justify-between w-full max-w-[420px] mb-3 px-2 z-10 items-end">
        <div className="text-2xl neon-text-green font-bold">
          {gameState.score.toString().padStart(4, '0')}
        </div>
        <div className="text-sm text-cyan-600 font-semibold tracking-widest uppercase">
          Score
        </div>
      </div>

      {/* Game Stage */}
      <div className="relative w-full max-w-[420px] aspect-square bg-[#030305] border border-cyan-500 neon-box-cyan rounded p-1 z-10 shadow-2xl shadow-cyan-900/20">
        <div 
          className="w-full h-full grid"
          style={{ 
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`, 
            gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))` 
          }}
        >
          {renderGrid()}
        </div>

        {/* Start / Game Over Overlay */}
        {(!gameState.isRunning || gameState.gameOver) && (
          <div className="absolute inset-0 bg-[#030305]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
            {gameState.gameOver ? (
              <>
                <h2 className="text-4xl font-bold mb-2 neon-text-magenta animate-pulse text-red-500">SYSTEM FAILURE</h2>
                <p className="text-xl mb-8 neon-text-cyan">FINAL SCORE: {gameState.score}</p>
              </>
            ) : (
              <h2 className="text-2xl font-bold mb-8 neon-text-cyan tracking-widest">AWAITING INPUT</h2>
            )}
            <button
              onClick={handleGameStart}
              className="px-8 py-3 text-lg font-bold uppercase tracking-widest text-[#030305] bg-cyan-400 rounded hover:bg-cyan-300 neon-box-cyan transition-all transform hover:scale-105 active:scale-95 flex items-center gap-3"
            >
              <Play fill="currentColor" size={20} />
              {gameState.gameOver ? 'Reboot' : 'Initialize'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 text-cyan-600/60 text-xs tracking-[0.2em] uppercase z-10 font-bold">
        Arrow Keys / WASD to Move
      </div>

      {/* Music Player */}
      <div className="mt-8 w-full max-w-[420px] bg-[#09090f] border border-magenta-500/50 neon-box-magenta rounded-xl p-4 z-10 flex flex-col gap-3 shadow-lg shadow-magenta-900/10">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2 text-magenta-400">
            <Music size={16} className="neon-text-magenta" />
            <span className="font-semibold text-xs tracking-widest">FREQ. AUDIO SYSTEM</span>
          </div>
          {isPlaying && (
            <div className="flex gap-1 items-end h-3">
              <div className="w-1 bg-magenta-500 animate-[bounce_1s_infinite] h-full"></div>
              <div className="w-1 bg-magenta-500 animate-[bounce_0.8s_infinite] h-2/3"></div>
              <div className="w-1 bg-magenta-500 animate-[bounce_1.2s_infinite] h-full"></div>
            </div>
          )}
        </div>

        <div className="bg-black/60 border border-magenta-900/40 rounded px-3 py-2 text-xs text-magenta-300 font-bold overflow-hidden whitespace-nowrap text-ellipsis tracking-wider relative">
          NOW_PLAYING: {TRACKS[currentTrackIndex].title}
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-4">
            <button onClick={skipBack} className="text-magenta-500 hover:text-magenta-300 transition-colors">
              <SkipBack size={20} />
            </button>
            <button 
              onClick={togglePlay} 
              className="p-3 bg-magenta-500 text-black rounded-full hover:bg-magenta-400 transition-colors transform hover:scale-105 neon-box-magenta focus:outline-none focus:ring-2 focus:ring-magenta-300"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={skipForward} className="text-magenta-500 hover:text-magenta-300 transition-colors">
              <SkipForward size={20} />
            </button>
          </div>
          
          <div className="flex items-center gap-2 text-magenta-500">
            <button onClick={toggleMute} className="hover:text-magenta-300 transition-colors focus:outline-none">
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input 
              type="range" 
              min="0" max="1" step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-20 accent-magenta-500 h-1 bg-magenta-900/50 rounded-lg appearance-none cursor-pointer focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
