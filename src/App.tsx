import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

// --- Constants & Types ---
const GRID_SIZE = 20;
const CELL_SIZE = 24; // Increased cell size to match 480x480 viewport (20x24 = 480)
const BOARD_SIZE = GRID_SIZE * CELL_SIZE;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Direction = 'UP';

const TRACKS = [
  { id: 1, title: "Neon Pulse", artist: "AI-Gen Master", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "Digital Mirage", artist: "Synth-Core V3", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "Glitch Garden", artist: "Neural Drift", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
];

// --- Helper Functions ---
const generateFood = (snake: Point[]): Point => {
  let newFood: Point;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    // eslint-disable-next-line no-loop-func
    if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
      break;
    }
  }
  return newFood;
};

// --- Components ---

function SnakeGame({ onScoreChange, onGameOver }: { onScoreChange: (score: number) => void, onGameOver: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);

  const directionRef = useRef(direction);
  directionRef.current = direction;

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameOver(false);
    setIsPaused(false);
    setScore(0);
    onScoreChange(0);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (directionRef.current !== 'DOWN') setDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (directionRef.current !== 'UP') setDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (directionRef.current !== 'RIGHT') setDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (directionRef.current !== 'LEFT') setDirection('RIGHT');
          break;
        case ' ':
          if (isGameOver) {
            resetGame();
          } else {
            setIsPaused(p => !p);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameOver]);

  useEffect(() => {
    if (isGameOver || isPaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = { ...head };

        switch (directionRef.current) {
          case 'UP': newHead.y -= 1; break;
          case 'DOWN': newHead.y += 1; break;
          case 'LEFT': newHead.x -= 1; break;
          case 'RIGHT': newHead.x += 1; break;
        }

        // Wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setIsGameOver(true);
          onGameOver();
          return prevSnake;
        }

        // Self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setIsGameOver(true);
          onGameOver();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          const newScore = score + 10;
          setScore(newScore);
          onScoreChange(newScore);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, 100);
    return () => clearInterval(intervalId);
  }, [direction, food, isGameOver, isPaused, score, onScoreChange, onGameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 242, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= BOARD_SIZE; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, BOARD_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(BOARD_SIZE, i);
      ctx.stroke();
    }

    // Draw food
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff007a';
    ctx.fillStyle = '#ff007a';
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      (CELL_SIZE / 2) * 0.7,
      0,
      2 * Math.PI
    );
    ctx.fill();

    // Draw snake
    snake.forEach((segment, index) => {
      if (index === 0) {
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ffffff';
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#39ff14';
        ctx.fillStyle = '#39ff14';
      }
      ctx.fillRect(
        segment.x * CELL_SIZE + 1,
        segment.y * CELL_SIZE + 1,
        CELL_SIZE - 2,
        CELL_SIZE - 2
      );
    });
    
    ctx.shadowBlur = 0;

    if (isGameOver) {
      ctx.fillStyle = 'rgba(5, 5, 8, 0.8)';
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#ff007a';
      ctx.fillStyle = '#ff007a';
      ctx.font = 'bold 32px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', BOARD_SIZE / 2, BOARD_SIZE / 2 - 10);
      
      ctx.shadowBlur = 5;
      ctx.shadowColor = '#00f2ff';
      ctx.fillStyle = '#00f2ff';
      ctx.font = '14px "Courier New", Courier, monospace';
      ctx.fillText('Press SPACE to restart', BOARD_SIZE / 2, BOARD_SIZE / 2 + 30);
    } else if (isPaused) {
      ctx.fillStyle = 'rgba(5, 5, 8, 0.6)';
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00f2ff';
      ctx.fillStyle = '#00f2ff';
      ctx.font = 'bold 32px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', BOARD_SIZE / 2, BOARD_SIZE / 2);
    }

  }, [snake, food, isGameOver, isPaused]);

  return (
    <div className="border-2 border-[#00f2ff] shadow-[0_0_30px_rgba(0,242,255,0.2),inset_0_0_15px_rgba(0,242,255,0.1)] bg-black relative">
      <canvas
        ref={canvasRef}
        width={BOARD_SIZE}
        height={BOARD_SIZE}
        className="bg-black relative z-10 block"
      />
    </div>
  );
}

export default function App() {
  const [score, setScore] = useState(0);
  
  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [bars, setBars] = useState<number[]>(Array(8).fill(10));
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => {
        console.error("Audio play failed:", e);
        setIsPlaying(false);
      });
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (!isPlaying) {
      setBars(Array(8).fill(10));
      return;
    }
    const interval = setInterval(() => {
      setBars(Array(8).fill(0).map(() => Math.max(10, Math.random() * 100)));
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleEnded = () => {
    nextTrack();
  };

  return (
    <div className="h-screen w-full bg-[#050508] text-white font-mono overflow-hidden flex flex-col">
      <audio 
        ref={audioRef} 
        src={currentTrack.url} 
        onEnded={handleEnded}
        preload="auto"
      />
      
      <div className="grid grid-cols-[280px_1fr] grid-rows-[1fr_100px] h-full border border-white/10">
        
        {/* Sidebar */}
        <aside className="bg-[#0f0f14] border-r border-[#00f2ff]/10 p-6 flex flex-col gap-5">
          <div className="text-[20px] font-bold text-[#00f2ff] drop-shadow-[0_0_10px_#00f2ff] mb-5 tracking-[2px]">
            SYNTH//SNAKE
          </div>
          
          <div className="flex-1">
            <p className="text-[11px] uppercase text-[#888899] tracking-[1px] mb-2.5">Library</p>
            <ul className="list-none">
              {TRACKS.map((track, idx) => (
                <li 
                  key={track.id}
                  onClick={() => { setCurrentTrackIndex(idx); setIsPlaying(true); }}
                  className={`p-3 rounded cursor-pointer flex flex-col gap-1 mb-2 border-l-2 transition-colors ${
                    idx === currentTrackIndex 
                      ? 'bg-[#00f2ff]/5 border-[#00f2ff]' 
                      : 'border-transparent hover:bg-white/5'
                  }`}
                >
                  <span className="text-[14px] text-white">{track.title}</span>
                  <span className="text-[11px] text-[#888899]">{track.artist}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-auto border-t border-white/5 pt-5">
            <p className="text-[11px] uppercase text-[#888899] tracking-[1px] mb-2.5">Controls</p>
            <p className="text-[11px] text-[#888899] leading-[1.6]">
              [W, A, S, D] to Move<br/>
              [Space] to Start/Pause
            </p>
          </div>
        </aside>

        {/* Main Game Area */}
        <main className="relative flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#11111a_0%,#050508_100%)]">
          <div className="absolute top-[30px] flex gap-10 text-[18px] text-[#00f2ff] drop-shadow-[0_0_8px_rgba(0,242,255,0.5)]">
            <div>SCORE: <span className="text-white">{score.toString().padStart(4, '0')}</span></div>
          </div>
          <SnakeGame onScoreChange={setScore} onGameOver={() => {}} />
        </main>

        {/* Player Bar */}
        <footer className="col-span-2 bg-[#0f0f14] border-t border-[#ff007a]/15 flex items-center px-10 gap-10">
          <div className="w-[240px]">
            <p className="text-[14px] font-bold text-[#00f2ff]">{currentTrack.title}</p>
            <p className="text-[11px] text-[#888899]">{currentTrack.artist}</p>
            <div className="w-full h-1 bg-white/5 relative mt-2.5">
              <div className="absolute h-full w-[42%] bg-gradient-to-r from-[#00f2ff] to-[#ff007a] shadow-[0_0_10px_#00f2ff]"></div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 flex-1">
            <button onClick={prevTrack} className="bg-transparent border-none text-white cursor-pointer text-[20px] flex items-center justify-center transition-transform hover:scale-110">
              ◀◀
            </button>
            <button onClick={togglePlay} className="w-[50px] h-[50px] rounded-full bg-[#ff007a] shadow-[0_0_15px_#ff007a] text-white flex items-center justify-center cursor-pointer transition-transform hover:scale-105">
              {isPlaying ? '||' : '▶'}
            </button>
            <button onClick={nextTrack} className="bg-transparent border-none text-white cursor-pointer text-[20px] flex items-center justify-center transition-transform hover:scale-110">
              ▶▶
            </button>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <VolumeX size={16} className="text-[#888899]" />
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-20 h-1 bg-white/5 rounded-full appearance-none cursor-pointer accent-[#00f2ff]"
              />
              <Volume2 size={16} className="text-[#888899]" />
            </div>
            
            <div className="flex items-end gap-[3px] h-[40px] w-[100px]">
              {bars.map((height, i) => (
                <div 
                  key={i}
                  className="w-1 bg-[#00f2ff] shadow-[0_0_5px_#00f2ff]"
                  style={{ height: `${height}%`, transition: 'height 0.1s ease' }}
                />
              ))}
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}
