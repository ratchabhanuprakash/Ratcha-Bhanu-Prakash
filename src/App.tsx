import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Volume2, VolumeX, Music, Trophy } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'Neon Drive (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Cyber City (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Synthwave Night (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;

type Point = { x: number; y: number };

const generateFood = (snake: Point[]): Point => {
  let newFood: Point;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    // eslint-disable-next-line no-loop-func
    if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
      break;
    }
  }
  return newFood;
};

export default function App() {
  // --- Audio State ---
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Snake State ---
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [dir, setDir] = useState<Point>({ x: 0, y: -1 });
  const [food, setFood] = useState<Point>({ x: 15, y: 5 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameStarted, setIsGameStarted] = useState(false);

  // Refs for callbacks
  const dirRef = useRef(dir);
  const foodRef = useRef(food);
  const snakeRef = useRef(snake);

  useEffect(() => { dirRef.current = dir; }, [dir]);
  useEffect(() => { foodRef.current = food; }, [food]);
  useEffect(() => { snakeRef.current = snake; }, [snake]);

  // Audio effect
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch((err) => console.log("Audio play blocked", err));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, trackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const skipForward = () => {
    setTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const skipBack = () => {
    setTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnded = () => skipForward();

  // Game Logic
  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setDir({ x: 0, y: -1 });
    setScore(0);
    setIsGameOver(false);
    setIsGameStarted(true);
    setFood(generateFood([{ x: 10, y: 10 }]));
  };

  const moveSnake = useCallback(() => {
    setSnake((prev) => {
      const head = prev[0];
      const currentDir = dirRef.current;
      const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

      // Wall collision
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE
      ) {
        setIsGameOver(true);
        return prev;
      }

      // Self collision
      if (prev.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prev;
      }

      const newSnake = [newHead, ...prev];

      // Food collision
      if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
        setScore((s) => {
          const newScore = s + 10;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [highScore]);

  useEffect(() => {
    if (!isGameStarted || isGameOver) return;
    // Speed increases slightly as score goes up
    const speed = Math.max(60, 150 - Math.floor(score / 50) * 10);
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [isGameStarted, isGameOver, score, moveSnake]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (!isGameStarted && e.key === ' ') {
        resetGame();
        return;
      }
      
      if (isGameOver && e.key === ' ') {
        resetGame();
        return;
      }

      // Prevent quick reverse 180s
      const currentDir = dirRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) setDir({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) setDir({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) setDir({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) setDir({ x: 1, y: 0 });
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameStarted, isGameOver]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-mono relative overflow-hidden select-none">
      
      {/* Background Ambience Styling */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none display-none md:block">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-600 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600 rounded-full blur-[120px]"></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col z-10 px-4 py-8 max-w-5xl mx-auto w-full items-center justify-between">
        
        {/* Header / Top Bar */}
        <header className="w-full flex flex-col md:flex-row justify-between items-center mb-8 gap-6 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-violet-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">
              NEON SNAKE
            </h1>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="flex flex-col items-end">
              <span className="text-xs uppercase tracking-widest text-cyan-400 opacity-80">Score</span>
              <span className="text-3xl font-regular drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">{score.toString().padStart(4, '0')}</span>
            </div>
            <div className="w-px h-10 bg-white/20"></div>
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1 text-xs uppercase tracking-widest text-pink-400 opacity-80">
                <Trophy size={12} />
                <span>High</span>
              </div>
              <span className="text-3xl font-regular drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">{highScore.toString().padStart(4, '0')}</span>
            </div>
          </div>
        </header>

        {/* Central Game Area */}
        <div className="relative group perspective-1000">
          <div className="relative border-2 border-cyan-400/50 rounded-lg p-2 bg-slate-950/80 backdrop-blur-md shadow-[0_0_30px_rgba(34,211,238,0.15)] transition-all duration-500 group-hover:shadow-[0_0_40px_rgba(34,211,238,0.25)] group-hover:border-cyan-400">
            
            {/* The Grid Canvas alternative */}
            <div 
              className="relative bg-slate-950 border border-white/5 rounded overflow-hidden"
              style={{
                width: `${GRID_SIZE * 20}px`,
                height: `${GRID_SIZE * 20}px`,
                backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)`,
                backgroundSize: '20px 20px'
              }}
            >
              {isGameStarted ? (
                <>
                  {/* Food */}
                  <div
                    className="absolute bg-lime-400 rounded-sm shadow-[0_0_12px_#a3e635] animate-pulse"
                    style={{
                      left: `${food.x * 20}px`,
                      top: `${food.y * 20}px`,
                      width: '20px',
                      height: '20px',
                      transform: 'scale(0.8)'
                    }}
                  />
                  
                  {/* Snake Segments */}
                  {snake.map((segment, index) => {
                    const isHead = index === 0;
                    return (
                      <div
                        key={`${segment.x}-${segment.y}-${index}`}
                        className={`absolute rounded-sm transition-all duration-75 ${
                          isHead 
                            ? 'bg-cyan-300 shadow-[0_0_15px_#67e8f9] z-10' 
                            : 'bg-indigo-500 shadow-[0_0_8px_#6366f1]'
                        }`}
                        style={{
                          left: `${segment.x * 20}px`,
                          top: `${segment.y * 20}px`,
                          width: '20px',
                          height: '20px',
                          transform: isHead ? 'scale(0.95)' : 'scale(0.85)'
                        }}
                      />
                    );
                  })}

                  {/* Game Over Overlay */}
                  {isGameOver && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                      <div className="text-pink-500 font-bold tracking-widest text-2xl mb-4 drop-shadow-[0_0_10px_#ec4899]">SYSTEM FAILURE</div>
                      <button 
                        onClick={resetGame}
                        className="flex items-center gap-2 border border-cyan-400 text-cyan-400 px-6 py-2 rounded-full hover:bg-cyan-400 hover:text-black transition-all hover:shadow-[0_0_15px_#22d3ee] font-bold uppercase tracking-wider"
                      >
                        <RotateCcw size={18} />
                        Reboot
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center z-20">
                  <button 
                    onClick={resetGame}
                    className="group flex flex-col items-center gap-4 text-cyan-400 hover:text-white transition-colors"
                  >
                    <div className="h-16 w-16 rounded-full border-2 border-cyan-400 flex items-center justify-center group-hover:bg-cyan-400 group-hover:text-black shadow-[0_0_20px_rgba(34,211,238,0.4)] group-hover:shadow-[0_0_30px_rgba(34,211,238,0.8)] transition-all">
                      <Play size={24} className="ml-1" />
                    </div>
                    <span className="uppercase tracking-[0.3em] text-sm font-bold opacity-80">Insert Coin</span>
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute -top-4 -left-4 w-8 h-8 border-t-2 border-l-2 border-pink-500 opacity-50"></div>
          <div className="absolute -bottom-4 -right-4 w-8 h-8 border-b-2 border-r-2 border-pink-500 opacity-50"></div>
        </div>

        {/* Music Player (Bottom) */}
        <div className="w-full max-w-sm mt-12 bg-black/40 border border-white/10 rounded-2xl p-4 backdrop-blur-xl shadow-2xl relative overflow-hidden">
          {/* Neon track glow effect behind player */}
          <div className="absolute -inset-1 bg-gradient-to-r from-pink-600 to-indigo-600 opacity-20 blur-lg -z-10"></div>
          
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className={`p-2 rounded-lg bg-white/5 border border-white/10 ${isPlaying ? 'animate-pulse shadow-[0_0_10px_rgba(236,72,153,0.5)] border-pink-500/50' : ''}`}>
                <Music size={16} className={isPlaying ? 'text-pink-400' : 'text-slate-500'} />
              </div>
              <div className="flex flex-col truncate">
                <span className="text-sm font-semibold tracking-wide truncate max-w-[200px]">
                  {TRACKS[trackIndex].title}
                </span>
                <span className="text-xs text-slate-400 tracking-wider">TRACK 0{trackIndex + 1} // AI</span>
              </div>
            </div>
            
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="text-slate-400 hover:text-white transition-colors p-2"
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-6">
            <button 
              onClick={skipBack}
              className="text-slate-400 hover:text-cyan-400 transition-colors"
            >
              <SkipBack size={24} />
            </button>
            <button 
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform hover:shadow-[0_0_20px_rgba(255,255,255,0.4)]"
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button 
              onClick={skipForward}
              className="text-slate-400 hover:text-cyan-400 transition-colors"
            >
              <SkipForward size={24} />
            </button>
          </div>

          <audio
            ref={audioRef}
            src={TRACKS[trackIndex].url}
            onEnded={handleTrackEnded}
            loop={false}
          />
        </div>
      </div>
    </div>
  );
}

