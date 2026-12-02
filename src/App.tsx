import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Lightbulb,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Snowflake,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  applyOutcomeAndRefill,
  areAdjacent,
  coordKey,
  createInitialBoard,
  emptyGemCounts,
  findAllValidMoves,
  findBestHint,
  findMatchGroups,
  isSpecialSwap,
  resolveMatchGroups,
  resolveSpecialSwap,
  shuffleBoard,
  swapTilesOnBoard,
} from './game/engine';
import {
  BLITZ_DURATION_SECONDS,
  CAMPAIGN_STAGES,
  HERO_ATELIER_IMAGE,
  PRESET_ARTWORKS,
} from './game/levels';
import { soundEngine } from './game/sound';
import {
  BOARD_SIZE,
  GEM_METADATA,
  type AppView,
  type BoardGrid,
  type CellCoord,
  type ClearedTileBurst,
  type FloatingCallout,
  type GameMode,
  type GameState,
  type GemType,
  type StageDefinition,
  type StudioArtwork,
} from './game/types';
import { ArtStudio } from './components/ArtStudio';
import { GemSvg } from './components/GemTile';
import { MatchBoard } from './components/MatchBoard';
import { RulesView } from './components/RulesView';
import { StagesView, type StageProgress } from './components/StagesView';

const STORAGE_PROGRESS_KEY = 'relic-cascade-progress-v1';
const STORAGE_BEST_KEY = 'relic-cascade-best-v1';

interface BestScores {
  campaign: number;
  blitz: number;
  zen: number;
}

function loadStageProgress(): Record<number, StageProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<number, StageProgress>;
  } catch {
    return {};
  }
}

function loadBestScores(): BestScores {
  try {
    const raw = localStorage.getItem(STORAGE_BEST_KEY);
    if (!raw) return { campaign: 0, blitz: 0, zen: 0 };
    return { campaign: 0, blitz: 0, zen: 0, ...(JSON.parse(raw) as Partial<BestScores>) };
  } catch {
    return { campaign: 0, blitz: 0, zen: 0 };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function App() {
  const [view, setView] = useState<AppView>('game');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('campaign');
  const [stageIndex, setStageIndex] = useState(0);

  const activeStage: StageDefinition = CAMPAIGN_STAGES[stageIndex] ?? CAMPAIGN_STAGES[0];

  // Core board & match state
  const [board, setBoard] = useState<BoardGrid>(() =>
    createInitialBoard(CAMPAIGN_STAGES[0].frostCoords)
  );
  const [selected, setSelected] = useState<CellCoord | null>(null);
  const [focused, setFocused] = useState<CellCoord>({ row: 3, col: 3 });
  const [hintPair, setHintPair] = useState<[CellCoord, CellCoord] | null>(null);
  const [clearingKeys, setClearingKeys] = useState<Set<string>>(() => new Set());
  const [invalidPair, setInvalidPair] = useState<[CellCoord, CellCoord] | null>(null);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [burstQueue, setBurstQueue] = useState<{ seq: number; bursts: ClearedTileBurst[] }>({
    seq: 0,
    bursts: [],
  });
  const [isBusy, setIsBusy] = useState(false);

  // Scoring & session metrics
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(CAMPAIGN_STAGES[0].moves);
  const [movesTaken, setMovesTaken] = useState(0);
  const [timeLeft, setTimeLeft] = useState(BLITZ_DURATION_SECONDS);
  const [collectedGems, setCollectedGems] = useState<Record<GemType, number>>(emptyGemCounts);
  const [frostCleared, setFrostCleared] = useState(0);
  const [currentCascade, setCurrentCascade] = useState(0);
  const [maxCascade, setMaxCascade] = useState(0);
  const [shuffleNotice, setShuffleNotice] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  // Persistence
  const [stageProgress, setStageProgress] = useState<Record<number, StageProgress>>(loadStageProgress);
  const [bestScores, setBestScores] = useState<BestScores>(loadBestScores);

  // Art Studio & custom backdrops/emblems
  const [artworks, setArtworks] = useState<StudioArtwork[]>(PRESET_ARTWORKS);
  const [activeBackdropId, setActiveBackdropId] = useState<string>(PRESET_ARTWORKS[0].id);
  const [activeEmblemId, setActiveEmblemId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const activeBackdrop = useMemo(
    () => artworks.find((a) => a.id === activeBackdropId) ?? artworks[0],
    [artworks, activeBackdropId]
  );
  const activeEmblemUrl = useMemo(
    () => artworks.find((a) => a.id === activeEmblemId)?.imageUrl ?? null,
    [artworks, activeEmblemId]
  );

  // Refs for async safety
  const runIdRef = useRef(0);
  const calloutIdRef = useRef(1);
  const scoreRef = useRef(0);
  const collectedRef = useRef<Record<GemType, number>>(emptyGemCounts());
  const frostClearedRef = useRef(0);
  const movesLeftRef = useRef(activeStage.moves);
  const modeRef = useRef<GameMode>(mode);
  const stageRef = useRef<StageDefinition>(activeStage);
  const gameStateRef = useRef<GameState>(gameState);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    stageRef.current = activeStage;
  }, [activeStage]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const persistBestScore = useCallback((targetMode: GameMode, nextScore: number) => {
    setBestScores((prev) => {
      if (nextScore <= prev[targetMode]) return prev;
      const updated = { ...prev, [targetMode]: nextScore };
      try {
        localStorage.setItem(STORAGE_BEST_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const persistStageWin = useCallback((stage: StageDefinition, finalScore: number) => {
    const stars =
      finalScore >= Math.round(stage.targetScore * 1.45)
        ? 3
        : finalScore >= Math.round(stage.targetScore * 1.15)
          ? 2
          : 1;

    setStageProgress((prev) => {
      const existing = prev[stage.id];
      const updated: Record<number, StageProgress> = {
        ...prev,
        [stage.id]: {
          completed: true,
          bestScore: Math.max(existing?.bestScore ?? 0, finalScore),
          stars: Math.max(existing?.stars ?? 0, stars),
        },
      };
      try {
        localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const pushCallout = useCallback(
    (row: number, col: number, text: string, subtext?: string, accent = false) => {
      const id = calloutIdRef.current++;
      setCallouts((prev) => [...prev.slice(-5), { id, row, col, text, subtext, accent }]);
      window.setTimeout(() => {
        setCallouts((prev) => prev.filter((item) => item.id !== id));
      }, 920);
    },
    []
  );

  const startSession = useCallback(
    (targetMode: GameMode, targetStageIndex: number) => {
      runIdRef.current++;
      const stage = CAMPAIGN_STAGES[targetStageIndex] ?? CAMPAIGN_STAGES[0];
      const frostCoords = targetMode === 'campaign' ? stage.frostCoords : [];
      const freshBoard = createInitialBoard(frostCoords);

      setMode(targetMode);
      setStageIndex(targetStageIndex);
      setBoard(freshBoard);
      setSelected(null);
      setHintPair(null);
      setClearingKeys(new Set());
      setInvalidPair(null);
      setCallouts([]);
      setIsBusy(false);

      setScore(0);
      scoreRef.current = 0;
      setMovesLeft(stage.moves);
      movesLeftRef.current = stage.moves;
      setMovesTaken(0);
      setTimeLeft(BLITZ_DURATION_SECONDS);
      const empty = emptyGemCounts();
      setCollectedGems(empty);
      collectedRef.current = empty;
      setFrostCleared(0);
      frostClearedRef.current = 0;
      setCurrentCascade(0);
      setMaxCascade(0);
      setShuffleNotice(null);

      setView('game');
      setGameState('PLAYING');
      soundEngine.playSelect();
    },
    []
  );

  // Blitz countdown timer (pauses automatically when not actively on Playing view)
  useEffect(() => {
    if (view !== 'game' || gameState !== 'PLAYING' || mode !== 'blitz') {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          persistBestScore('blitz', scoreRef.current);
          setGameState('GAME_OVER');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [view, gameState, mode, persistBestScore]);

  const checkCampaignObjectivesComplete = useCallback(
    (
      stage: StageDefinition,
      currScore: number,
      currGems: Record<GemType, number>,
      currFrost: number
    ): boolean => {
      if (currScore < stage.targetScore) return false;
      for (const obj of stage.objectives) {
        if (obj.kind === 'frost' && currFrost < obj.target) return false;
        if (obj.kind === 'gem' && obj.gem && currGems[obj.gem] < obj.target) return false;
      }
      return true;
    },
    []
  );

  const executeSwap = useCallback(
    async (a: CellCoord, b: CellCoord) => {
      if (isBusy || gameStateRef.current !== 'PLAYING') return;
      if (!areAdjacent(a, b)) return;

      const myRun = ++runIdRef.current;
      setSelected(null);
      setHintPair(null);
      setIsBusy(true);

      const specialTrigger = isSpecialSwap(board, a, b);
      const swapped = swapTilesOnBoard(board, a, b);
      const initialGroups = specialTrigger ? [] : findMatchGroups(swapped);

      if (!specialTrigger && initialGroups.length === 0) {
        // Bounce back invalid swap
        soundEngine.playInvalid();
        setInvalidPair([a, b]);
        await sleep(220);
        if (runIdRef.current !== myRun) return;
        setInvalidPair(null);
        setIsBusy(false);
        return;
      }

      soundEngine.playSwap();
      setBoard(swapped);

      const nextMovesLeft = modeRef.current === 'campaign' ? Math.max(0, movesLeftRef.current - 1) : movesLeftRef.current;
      movesLeftRef.current = nextMovesLeft;
      setMovesLeft(nextMovesLeft);
      setMovesTaken((prev) => prev + 1);

      await sleep(155);
      if (runIdRef.current !== myRun) return;

      let workingBoard = swapped;
      let cascade = 1;
      let pendingSpecialSwap = specialTrigger;
      let pendingGroups = initialGroups;

      while (pendingSpecialSwap || pendingGroups.length > 0) {
        if (runIdRef.current !== myRun) return;

        setCurrentCascade(cascade);
        setMaxCascade((prev) => Math.max(prev, cascade));

        const outcome = pendingSpecialSwap
          ? resolveSpecialSwap(workingBoard, a, b, cascade)
          : resolveMatchGroups(workingBoard, pendingGroups, cascade, cascade === 1 ? [b, a] : []);

        pendingSpecialSwap = false;

        // Sound & particle feedback
        if (outcome.comboLabel || outcome.bursts.some((item) => item.special !== 'none')) {
          soundEngine.playSpecialBlast();
        } else {
          soundEngine.playMatch(cascade);
        }

        const keys = new Set(outcome.clearedCoords.map((c) => coordKey(c.row, c.col)));
        setClearingKeys(keys);
        setBurstQueue((prev) => ({ seq: prev.seq + 1, bursts: outcome.bursts }));

        // Update scores & counters
        const updatedScore = scoreRef.current + outcome.pointsEarned;
        scoreRef.current = updatedScore;
        setScore(updatedScore);
        persistBestScore(modeRef.current, updatedScore);

        const nextGems: Record<GemType, number> = { ...collectedRef.current };
        for (const gem of Object.keys(outcome.gemCounts) as GemType[]) {
          nextGems[gem] += outcome.gemCounts[gem];
        }
        collectedRef.current = nextGems;
        setCollectedGems(nextGems);

        const nextFrost = frostClearedRef.current + outcome.frostCleared;
        frostClearedRef.current = nextFrost;
        setFrostCleared(nextFrost);

        // Blitz bonus time on 3x+ cascades
        if (modeRef.current === 'blitz' && cascade >= 3) {
          setTimeLeft((t) => Math.min(BLITZ_DURATION_SECONDS, t + 2));
        }

        // Compute callout anchor near centroid of cleared tiles
        if (outcome.clearedCoords.length > 0) {
          const avgRow =
            outcome.clearedCoords.reduce((acc, c) => acc + c.row, 0) /
            outcome.clearedCoords.length;
          const avgCol =
            outcome.clearedCoords.reduce((acc, c) => acc + c.col, 0) /
            outcome.clearedCoords.length;

          const subtext =
            outcome.comboLabel ??
            (cascade >= 2 ? `${cascade}x Cascade` : undefined);
          pushCallout(
            avgRow,
            avgCol,
            `+${outcome.pointsEarned}`,
            subtext,
            cascade >= 2 || Boolean(outcome.comboLabel)
          );
        }

        await sleep(175);
        if (runIdRef.current !== myRun) return;

        setClearingKeys(new Set());
        workingBoard = applyOutcomeAndRefill(workingBoard, outcome);
        setBoard(workingBoard);

        await sleep(235);
        if (runIdRef.current !== myRun) return;

        pendingGroups = findMatchGroups(workingBoard);
        cascade++;
      }

      // Check deadlock and auto-shuffle if needed
      if (findAllValidMoves(workingBoard, modeRef.current === 'campaign' ? stageRef.current.objectives : []).length === 0) {
        soundEngine.playShuffle();
        setShuffleNotice('No legal swaps remained — tray reshuffled');
        workingBoard = shuffleBoard(workingBoard);
        setBoard(workingBoard);
        window.setTimeout(() => {
          setShuffleNotice(null);
        }, 2600);
      }

      setCurrentCascade(0);

      // Evaluate campaign win/loss
      if (modeRef.current === 'campaign') {
        const stage = stageRef.current;
        const won = checkCampaignObjectivesComplete(
          stage,
          scoreRef.current,
          collectedRef.current,
          frostClearedRef.current
        );
        if (won) {
          const moveBonus = movesLeftRef.current * 150;
          if (moveBonus > 0) {
            const finalScore = scoreRef.current + moveBonus;
            scoreRef.current = finalScore;
            setScore(finalScore);
            persistBestScore('campaign', finalScore);
            persistStageWin(stage, finalScore);
          } else {
            persistStageWin(stage, scoreRef.current);
          }
          soundEngine.playVictory();
          setIsBusy(false);
          setGameState('ROUND_SUMMARY');
          return;
        }

        if (movesLeftRef.current <= 0) {
          setIsBusy(false);
          setGameState('GAME_OVER');
          return;
        }
      }

      setIsBusy(false);
    },
    [
      board,
      isBusy,
      persistBestScore,
      persistStageWin,
      pushCallout,
      checkCampaignObjectivesComplete,
    ]
  );

  const handleSelectCell = useCallback(
    (coord: CellCoord) => {
      if (isBusy || gameState !== 'PLAYING') return;
      setFocused(coord);

      if (!selected) {
        soundEngine.playSelect();
        setSelected(coord);
        return;
      }

      if (selected.row === coord.row && selected.col === coord.col) {
        setSelected(null);
        return;
      }

      if (areAdjacent(selected, coord)) {
        void executeSwap(selected, coord);
      } else {
        soundEngine.playSelect();
        setSelected(coord);
      }
    },
    [isBusy, gameState, selected, executeSwap]
  );

  const handleTriggerHint = useCallback(() => {
    if (isBusy || gameState !== 'PLAYING') return;
    const hint = findBestHint(board, mode === 'campaign' ? activeStage.objectives : []);
    if (hint) {
      soundEngine.playSelect();
      setHintPair(hint);
      setFocused(hint[0]);
    }
  }, [isBusy, gameState, board, mode, activeStage]);

  const handleManualShuffle = useCallback(() => {
    if (isBusy || gameState !== 'PLAYING') return;
    soundEngine.playShuffle();
    setSelected(null);
    setHintPair(null);
    setBoard((prev) => shuffleBoard(prev));
    setShuffleNotice('Tray reshuffled');
    window.setTimeout(() => setShuffleNotice(null), 1800);
  }, [isBusy, gameState]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard navigation when playing
  useEffect(() => {
    if (view !== 'game' || (gameState !== 'PLAYING' && gameState !== 'PAUSED')) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        setGameState((curr) => (curr === 'PLAYING' ? 'PAUSED' : curr === 'PAUSED' ? 'PLAYING' : curr));
        return;
      }

      if (gameState !== 'PLAYING' || isBusy) return;

      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        handleTriggerHint();
        return;
      }

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dc = 1;

      if (dr !== 0 || dc !== 0) {
        e.preventDefault();
        const nextRow = Math.max(0, Math.min(BOARD_SIZE - 1, focused.row + dr));
        const nextCol = Math.max(0, Math.min(BOARD_SIZE - 1, focused.col + dc));
        if (selected && areAdjacent(selected, { row: nextRow, col: nextCol })) {
          void executeSwap(selected, { row: nextRow, col: nextCol });
        } else {
          setFocused({ row: nextRow, col: nextCol });
        }
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSelectCell(focused);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, gameState, isBusy, focused, selected, executeSwap, handleSelectCell, handleTriggerHint]);

  const handlePrimaryHeaderAction = () => {
    if (view === 'game' && gameState === 'PLAYING') {
      startSession(mode, stageIndex);
    } else {
      startSession(mode, stageIndex);
    }
  };

  const scoreRatio =
    mode === 'campaign'
      ? Math.min(100, Math.round((score / activeStage.targetScore) * 100))
      : 100;

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B121E] text-[#F4F1EA]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B121E]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-5 sm:px-8 h-16">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('game');
              setGameState('TITLE_MENU');
            }}
            className="font-display text-xl font-semibold tracking-tight text-[#F4F1EA] hover:text-[#FDE68A] transition-colors whitespace-nowrap shrink-0"
          >
            Relic Cascade
          </button>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 sm:gap-7 text-sm font-medium overflow-x-auto"
          >
            {(
              [
                { id: 'game', label: 'Play' },
                { id: 'stages', label: 'Stages' },
                { id: 'studio', label: 'Art Studio' },
                { id: 'rules', label: 'Rules' },
              ] as Array<{ id: AppView; label: string }>
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#F4F1EA] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#D99B38]'
                      : 'text-[#9AA6B8] hover:text-[#F4F1EA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryHeaderAction}
              className="rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap shrink-0"
            >
              {view === 'game' && gameState === 'PLAYING' ? 'Restart' : 'New Game'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {view === 'studio' && (
          <ArtStudio
            artworks={artworks}
            activeBackdropId={activeBackdropId}
            activeEmblemId={activeEmblemId}
            onAddArtwork={(art) => setArtworks((prev) => [art, ...prev])}
            onSelectBackdrop={(art) => setActiveBackdropId(art.id)}
            onSelectEmblem={(art) => setActiveEmblemId(art ? art.id : null)}
            onReturnToGame={() => {
              setView('game');
              if (gameState === 'TITLE_MENU') {
                startSession(mode, stageIndex);
              }
            }}
          />
        )}

        {view === 'stages' && (
          <StagesView
            progress={stageProgress}
            activeStageId={activeStage.id}
            onSelectStage={(stage) => {
              const idx = CAMPAIGN_STAGES.findIndex((s) => s.id === stage.id);
              startSession('campaign', idx >= 0 ? idx : 0);
            }}
          />
        )}

        {view === 'rules' && (
          <RulesView
            onPlayNow={() => {
              if (gameState === 'TITLE_MENU') {
                startSession(mode, stageIndex);
              } else {
                setView('game');
              }
            }}
          />
        )}

        {/* Game View: Title Menu or Active Arena */}
        {view === 'game' && gameState === 'TITLE_MENU' && (
          <section className="mx-auto w-full max-w-[1220px] flex-1 flex items-center px-5 sm:px-8 py-10 sm:py-14">
            <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Editorial Launch Column */}
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-[#D99B38]">
                  Lapidary Match-3 · 6 Gemstone Cuts · Custom 4K Studio
                </p>

                <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F4F1EA] leading-[1.12]">
                  Cut, align, and cascade precious relics.
                </h1>

                <p className="mt-4 text-[15px] sm:text-base leading-relaxed text-[#9AA6B8] max-w-xl">
                  Swap faceted stones across an inlaid velvet workbench. Forge Line Prisms, Sunburst Bombs, and Chromatic Stars—and craft custom high-resolution arena backdrops in the Art Studio.
                </p>

                {/* Interactive Mode Selector */}
                <div className="mt-8">
                  <div className="text-xs font-medium text-[#9AA6B8] mb-2.5">Select Game Mode</div>
                  <div
                    role="tablist"
                    aria-label="Game mode"
                    className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#121C2C] p-1 border border-white/[0.08]"
                  >
                    {(
                      [
                        { id: 'campaign', label: 'Campaign' },
                        { id: 'blitz', label: 'Timed Blitz' },
                        { id: 'zen', label: 'Zen Endless' },
                      ] as Array<{ id: GameMode; label: string }>
                    ).map((opt) => {
                      const active = mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setMode(opt.id)}
                          className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#1F2F47] text-[#F4F1EA]'
                              : 'text-[#9AA6B8] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-3 text-sm text-[#CBD5E1]">
                    {mode === 'campaign' &&
                      `Stage 0${activeStage.id}: ${activeStage.name} — ${activeStage.moves} moves to score ${activeStage.targetScore.toLocaleString()} and clear all objectives.`}
                    {mode === 'blitz' &&
                      '90-second arcade score attack. Trigger 3x or higher cascades to earn bonus seconds on the clock.'}
                    {mode === 'zen' &&
                      'Unhurried endless tray with no move cap or timer. Ideal for chaining Chromatic Stars and testing custom backdrops.'}
                  </p>
                </div>

                {/* Clean unboxed high-score summary */}
                <div className="mt-7 pt-6 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#9AA6B8]">
                  <span>
                    Best {mode === 'campaign' ? 'Campaign' : mode === 'blitz' ? 'Blitz' : 'Zen'}:{' '}
                    <strong className="font-mono text-[#F4F1EA] tabular-nums">
                      {bestScores[mode].toLocaleString()}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Stages Cleared:{' '}
                    <strong className="font-mono text-[#F4F1EA] tabular-nums">
                      {Object.values(stageProgress).filter((s) => s.completed).length}/
                      {CAMPAIGN_STAGES.length}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Active Surface: <strong className="text-[#F4F1EA]">{activeBackdrop.title}</strong>
                  </span>
                </div>

                {/* Primary & Secondary Actions */}
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => startSession(mode, stageIndex)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] px-6 py-3 text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Game</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('studio')}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 hover:bg-white/[0.06] px-5 py-3 text-sm font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                  >
                    <Palette className="w-4 h-4 text-[#D99B38]" />
                    <span>Open Art Studio</span>
                  </button>
                </div>
              </div>

              {/* Right Framed Editorial Photography */}
              <div className="lg:col-span-6 flex">
                <div className="relative w-full overflow-hidden rounded-2xl border border-[#E2C894]/20 bg-[#121C2C] shadow-[0_24px_60px_rgba(0,0,0,0.5)] min-h-[320px]">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_ATELIER_IMAGE}
                      alt="Six faceted gemstones arranged on a midnight navy velvet jeweler tray next to an antique brass loupe"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#162236] to-[#0B121E]">
                      <div className="grid grid-cols-3 gap-5">
                        {(['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst', 'pearl'] as GemType[]).map(
                          (g) => (
                            <div key={g} className="w-16 h-16">
                              <GemSvg gem={g} />
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B121E]/90 via-[#0B121E]/40 to-transparent p-6">
                    <p className="text-xs font-mono text-[#E2C894]">
                      Six Distinct Cuts · Octagon · Teardrop · Hexagon · Diamond · Trillion · Cabochon
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Active Gameplay Arena */}
        {view === 'game' && gameState !== 'TITLE_MENU' && (
          <section className="relative flex-1 flex items-center py-6 sm:py-8 px-4 sm:px-8 overflow-hidden">
            {/* Full-bleed Arena Backdrop + Measured Contrast Scrim */}
            <div className="pointer-events-none absolute inset-0 z-0">
              <img
                src={activeBackdrop.imageUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[#080E18]/74 backdrop-blur-[1px]" />
            </div>

            <div className="relative z-10 mx-auto w-full max-w-[1160px] grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
              {/* Dominant Focal Anchor: 8x8 Match-3 Tray */}
              <div className="lg:col-span-7 flex flex-col items-center">
                <MatchBoard
                  board={board}
                  selected={selected}
                  focused={focused}
                  hintPair={hintPair}
                  clearingKeys={clearingKeys}
                  invalidPair={invalidPair}
                  callouts={callouts}
                  burstQueue={burstQueue}
                  disabled={isBusy || gameState !== 'PLAYING'}
                  customEmblemUrl={activeEmblemUrl}
                  onSelectCell={handleSelectCell}
                  onSwipeSwap={(from, to) => {
                    void executeSwap(from, to);
                  }}
                  onMoveFocus={setFocused}
                />

                {shuffleNotice && (
                  <p
                    role="status"
                    className="mt-3 text-xs font-medium text-[#FDE68A] tracking-wide"
                  >
                    {shuffleNotice}
                  </p>
                )}
              </div>

              {/* Right Telemetry & Objectives Rail */}
              <aside className="lg:col-span-5 rounded-2xl border border-white/[0.1] bg-[#0F1827]/94 p-6 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                {/* Header & Mode Context */}
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
                  <div>
                    <p className="text-xs font-medium text-[#D99B38]">
                      {mode === 'campaign'
                        ? `Campaign · Stage 0${activeStage.id}`
                        : mode === 'blitz'
                          ? 'Timed Blitz · 90s Score Attack'
                          : 'Zen Endless · Free Play'}
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4F1EA]">
                      {mode === 'campaign'
                        ? activeStage.name
                        : mode === 'blitz'
                          ? 'Blitz Workbench'
                          : 'Endless Tray'}
                    </h1>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                      className="p-2.5 rounded-lg border border-white/10 text-[#CBD5E1] hover:text-[#F4F1EA] hover:bg-white/[0.06] transition-colors"
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGameState((curr) =>
                          curr === 'PLAYING' ? 'PAUSED' : curr === 'PAUSED' ? 'PLAYING' : curr
                        )
                      }
                      aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                      className="p-2.5 rounded-lg border border-white/10 text-[#CBD5E1] hover:text-[#F4F1EA] hover:bg-white/[0.06] transition-colors"
                    >
                      {gameState === 'PAUSED' ? (
                        <Play className="w-4 h-4" />
                      ) : (
                        <Pause className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Primary Tabular Numerals Readout */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <div className="text-xs text-[#9AA6B8]">
                      {mode === 'campaign'
                        ? 'Moves Remaining'
                        : mode === 'blitz'
                          ? 'Time Remaining'
                          : 'Moves Taken'}
                    </div>
                    <div
                      className={`mt-1 font-mono text-3xl font-semibold tabular-nums ${
                        (mode === 'campaign' && movesLeft <= 5) ||
                        (mode === 'blitz' && timeLeft <= 15)
                          ? 'text-[#FB7185]'
                          : 'text-[#F4F1EA]'
                      }`}
                    >
                      {mode === 'campaign'
                        ? movesLeft
                        : mode === 'blitz'
                          ? formatTimer(timeLeft)
                          : movesTaken}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[#9AA6B8]">
                      {mode === 'campaign'
                        ? `Score · Goal ${activeStage.targetScore.toLocaleString()}`
                        : `Score · Best ${bestScores[mode].toLocaleString()}`}
                    </div>
                    <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#FDE68A]">
                      {score.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Campaign Score Progress Bar */}
                {mode === 'campaign' && (
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#9AA6B8] mb-1.5">
                      <span>Score Target</span>
                      <span className="font-mono tabular-nums text-[#F4F1EA]">
                        {scoreRatio}%{score >= activeStage.targetScore ? ' · Reached' : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D99B38] transition-all duration-300"
                        style={{ width: `${scoreRatio}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Campaign Stage Objectives */}
                {mode === 'campaign' && (
                  <div className="pt-5 border-t border-white/[0.08] space-y-3">
                    <div className="text-xs font-medium text-[#9AA6B8]">Stage Objectives</div>
                    {activeStage.objectives.map((obj, idx) => {
                      const current =
                        obj.kind === 'frost'
                          ? frostCleared
                          : obj.gem
                            ? collectedGems[obj.gem]
                            : 0;
                      const done = current >= obj.target;

                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {obj.kind === 'frost' ? (
                              <span className="w-7 h-7 rounded-md bg-[#2B3F59] border border-[#93C5FD]/40 flex items-center justify-center shrink-0">
                                <Snowflake className="w-4 h-4 text-[#93C5FD]" />
                              </span>
                            ) : (
                              <span className="w-7 h-7 shrink-0">
                                <GemSvg gem={obj.gem!} />
                              </span>
                            )}
                            <span className="text-sm font-medium text-[#F4F1EA] truncate">
                              {obj.kind === 'frost'
                                ? 'Clear Frosted Wells'
                                : `Collect ${GEM_METADATA[obj.gem!].name}`}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 font-mono text-sm tabular-nums shrink-0">
                            {done ? (
                              <span className="inline-flex items-center gap-1 text-[#34D399] font-medium">
                                <Check className="w-4 h-4" />
                                Done
                              </span>
                            ) : (
                              <span className="text-[#F4F1EA]">
                                {Math.min(current, obj.target)}/{obj.target}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Cascade Telemetry Line */}
                <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#9AA6B8]">
                  <span>
                    Current Chain:{' '}
                    <strong className="font-mono text-[#F4F1EA] tabular-nums">
                      {currentCascade > 0 ? `${currentCascade}x` : 'Ready'}
                    </strong>
                  </span>
                  <span>
                    Peak Cascade:{' '}
                    <strong className="font-mono text-[#F4F1EA] tabular-nums">
                      {maxCascade > 0 ? `${maxCascade}x` : '—'}
                    </strong>
                  </span>
                </div>

                {/* Functional Controls */}
                <div className="pt-4 border-t border-white/[0.08] grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy || gameState !== 'PLAYING'}
                    onClick={handleTriggerHint}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#162338] hover:bg-[#1E2F4A] disabled:opacity-45 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                  >
                    <Lightbulb className="w-4 h-4 text-[#D99B38]" />
                    <span>Hint</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || gameState !== 'PLAYING'}
                    onClick={handleManualShuffle}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#162338] hover:bg-[#1E2F4A] disabled:opacity-45 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4 text-[#9AA6B8]" />
                    <span>Shuffle</span>
                  </button>
                </div>

                {/* Quick Art Studio Backdrop Switcher */}
                <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-[#9AA6B8]">Arena Backdrop</div>
                    <div className="text-xs font-medium text-[#F4F1EA] truncate mt-0.5">
                      {activeBackdrop.title}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setView('studio')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99B38] hover:text-[#FDE68A] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Art Studio</span>
                  </button>
                </div>
              </aside>
            </div>

            {/* Pause Overlay */}
            {gameState === 'PAUSED' && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="pause-title"
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A12]/80 backdrop-blur-sm p-5"
              >
                <div className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#121C2C] p-7 text-center shadow-2xl">
                  <p className="text-xs font-medium text-[#D99B38]">Game Paused</p>
                  <h2 id="pause-title" className="mt-1.5 font-display text-2xl font-semibold text-[#F4F1EA]">
                    Take a Breather
                  </h2>
                  <p className="mt-2 text-sm text-[#9AA6B8]">
                    Your current tray, score, and objectives are preserved.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => setGameState('PLAYING')}
                      className="w-full rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] px-4 py-2.5 text-sm font-semibold text-[#0B121E] transition-colors"
                    >
                      Resume Game
                    </button>
                    <button
                      type="button"
                      onClick={() => startSession(mode, stageIndex)}
                      className="w-full rounded-lg border border-white/12 hover:bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors"
                    >
                      Restart Tray
                    </button>
                    <button
                      type="button"
                      onClick={() => setGameState('TITLE_MENU')}
                      className="w-full rounded-lg px-4 py-2 text-xs font-medium text-[#9AA6B8] hover:text-[#F4F1EA] transition-colors"
                    >
                      Main Menu
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Stage Victory Modal */}
            {gameState === 'ROUND_SUMMARY' && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="victory-title"
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A12]/82 backdrop-blur-sm p-5"
              >
                <div className="w-full max-w-md rounded-2xl border border-[#D99B38]/40 bg-[#121C2C] p-7 text-center shadow-2xl">
                  <p className="text-xs font-medium text-[#34D399]">
                    Stage 0{activeStage.id} Cleared
                  </p>
                  <h2 id="victory-title" className="mt-1.5 font-display text-3xl font-semibold text-[#F4F1EA]">
                    {activeStage.name} Complete
                  </h2>

                  <div className="mt-4 flex items-center justify-center gap-2">
                    {[1, 2, 3].map((n) => {
                      const earned =
                        score >= Math.round(activeStage.targetScore * 1.45)
                          ? 3
                          : score >= Math.round(activeStage.targetScore * 1.15)
                            ? 2
                            : 1;
                      return (
                        <Star
                          key={n}
                          className={`w-6 h-6 ${
                            earned >= n ? 'text-[#D99B38] fill-[#D99B38]' : 'text-white/15'
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4 py-4 border-y border-white/[0.08]">
                    <div>
                      <div className="text-xs text-[#9AA6B8]">Final Score</div>
                      <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#FDE68A]">
                        {score.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#9AA6B8]">Peak Cascade</div>
                      <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
                        {Math.max(maxCascade, 1)}x
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    {stageIndex + 1 < CAMPAIGN_STAGES.length ? (
                      <button
                        type="button"
                        onClick={() => startSession('campaign', stageIndex + 1)}
                        className="flex-1 rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] px-5 py-3 text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap"
                      >
                        Next Stage
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startSession('blitz', 0)}
                        className="flex-1 rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] px-5 py-3 text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap"
                      >
                        Try Timed Blitz
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startSession('campaign', stageIndex)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 hover:bg-white/[0.06] px-4 py-3 text-sm font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Play Again</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Modal */}
            {gameState === 'GAME_OVER' && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="gameover-title"
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A12]/82 backdrop-blur-sm p-5"
              >
                <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#121C2C] p-7 text-center shadow-2xl">
                  <p className="text-xs font-medium text-[#FB7185]">
                    {mode === 'blitz' ? 'Time Expired' : 'Out of Moves'}
                  </p>
                  <h2 id="gameover-title" className="mt-1.5 font-display text-3xl font-semibold text-[#F4F1EA]">
                    {mode === 'blitz' ? 'Blitz Round Complete' : 'Tray Locked'}
                  </h2>

                  <div className="mt-6 grid grid-cols-2 gap-4 py-4 border-y border-white/[0.08]">
                    <div>
                      <div className="text-xs text-[#9AA6B8]">Final Score</div>
                      <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#FDE68A]">
                        {score.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#9AA6B8]">Best Record</div>
                      <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
                        {bestScores[mode].toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => startSession(mode, stageIndex)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] px-5 py-3 text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Play Again</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGameState('TITLE_MENU')}
                      className="flex-1 rounded-lg border border-white/15 hover:bg-white/[0.06] px-4 py-3 text-sm font-medium text-[#F4F1EA] transition-colors whitespace-nowrap"
                    >
                      Main Menu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
