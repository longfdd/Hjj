import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  BOARD_SIZE,
  GEM_METADATA,
  type BoardGrid,
  type CellCoord,
  type ClearedTileBurst,
  type FloatingCallout,
} from '../game/types';
import { GemTile } from './GemTile';

interface MatchBoardProps {
  board: BoardGrid;
  selected: CellCoord | null;
  focused: CellCoord;
  hintPair: [CellCoord, CellCoord] | null;
  clearingKeys: Set<string>;
  invalidPair: [CellCoord, CellCoord] | null;
  callouts: FloatingCallout[];
  burstQueue: { seq: number; bursts: ClearedTileBurst[] };
  disabled: boolean;
  customEmblemUrl: string | null;
  onSelectCell: (coord: CellCoord) => void;
  onSwipeSwap: (from: CellCoord, to: CellCoord) => void;
  onMoveFocus: (coord: CellCoord) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
}

export const MatchBoard: React.FC<MatchBoardProps> = ({
  board,
  selected,
  focused,
  hintPair,
  clearingKeys,
  invalidPair,
  callouts,
  burstQueue,
  disabled,
  customEmblemUrl,
  onSelectCell,
  onSwipeSwap,
  onMoveFocus,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  const dragStartRef = useRef<{
    coord: CellCoord;
    x: number;
    y: number;
    swiped: boolean;
  } | null>(null);

  // Trigger particle bursts on match clears
  useEffect(() => {
    if (burstQueue.seq === 0 || burstQueue.bursts.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    const cellW = rect.width / BOARD_SIZE;
    const cellH = rect.height / BOARD_SIZE;

    for (const burst of burstQueue.bursts) {
      const cx = (burst.col + 0.5) * cellW;
      const cy = (burst.row + 0.5) * cellH;
      const meta = GEM_METADATA[burst.gem];
      const count = burst.special !== 'none' ? 14 : 7;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = (burst.special !== 'none' ? 2.6 : 1.7) + Math.random() * 2.2;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 3 + Math.random() * 3.5,
          color: i % 3 === 0 ? meta.highlightHex : burst.special !== 'none' ? '#FDE68A' : meta.colorHex,
          alpha: 1,
          decay: 0.032 + Math.random() * 0.02,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.25,
        });
      }
    }

    const renderLoop = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const remaining: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rotation += p.vRot;
        p.alpha -= p.decay;
        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.72, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          remaining.push(p);
        }
      }
      ctx.restore();
      particlesRef.current = remaining;

      if (remaining.length > 0) {
        rafRef.current = requestAnimationFrame(renderLoop);
      } else {
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(renderLoop);
    }
  }, [burstQueue]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent, row: number, col: number) => {
    if (disabled) return;
    onMoveFocus({ row, col });
    dragStartRef.current = {
      coord: { row, col },
      x: e.clientX,
      y: e.clientY,
      swiped: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragStartRef.current;
    if (!drag || drag.swiped || disabled) return;

    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const threshold = 22;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    let targetRow = drag.coord.row;
    let targetCol = drag.coord.col;

    if (Math.abs(dx) > Math.abs(dy)) {
      targetCol += dx > 0 ? 1 : -1;
    } else {
      targetRow += dy > 0 ? 1 : -1;
    }

    if (targetRow >= 0 && targetRow < BOARD_SIZE && targetCol >= 0 && targetCol < BOARD_SIZE) {
      drag.swiped = true;
      onSwipeSwap(drag.coord, { row: targetRow, col: targetCol });
    }
  };

  const handlePointerUp = (row: number, col: number) => {
    const drag = dragStartRef.current;
    dragStartRef.current = null;
    if (disabled) return;
    if (drag && drag.swiped) return;
    onSelectCell({ row, col });
  };

  const isCoordMatch = (coord: CellCoord | null, row: number, col: number) =>
    coord !== null && coord.row === row && coord.col === col;

  const isHinted = (row: number, col: number) =>
    hintPair !== null &&
    ((hintPair[0].row === row && hintPair[0].col === col) ||
      (hintPair[1].row === row && hintPair[1].col === col));

  const isInvalid = (row: number, col: number) =>
    invalidPair !== null &&
    ((invalidPair[0].row === row && invalidPair[0].col === col) ||
      (invalidPair[1].row === row && invalidPair[1].col === col));

  return (
    <div className="relative mx-auto w-full max-w-[560px] select-none touch-none">
      {/* Outer lapidary brass & dark slate tray frame */}
      <div
        ref={boardRef}
        role="grid"
        aria-label="Relic Cascade 8 by 8 Match-3 game board"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          dragStartRef.current = null;
        }}
        className="relative aspect-square w-full rounded-[18px] border border-[#E2C894]/25 bg-[#0D1522]/92 p-2.5 sm:p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        {/* Recessed 8x8 gemstone grid */}
        <div className="relative grid h-full w-full grid-cols-8 grid-rows-8 gap-1 sm:gap-1.5 rounded-[10px] bg-[#080E18]/90 p-1.5 sm:p-2 border border-white/[0.06]">
          {board.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const key = `${r},${c}`;
              const isSelected = isCoordMatch(selected, r, c);
              const isFocused = focused.row === r && focused.col === c;
              const hinted = isHinted(r, c);
              const invalid = isInvalid(r, c);
              const clearing = clearingKeys.has(key);
              const tile = cell.tile;
              const checkerboard = (r + c) % 2 === 0;

              return (
                <button
                  key={key}
                  type="button"
                  role="gridcell"
                  aria-label={
                    tile
                      ? `Row ${r + 1}, Column ${c + 1}, ${GEM_METADATA[tile.gem].name}${
                          tile.special !== 'none' ? ` ${tile.special}` : ''
                        }${cell.frost > 0 ? ', Frosted well' : ''}`
                      : `Row ${r + 1}, Column ${c + 1}, Empty`
                  }
                  aria-selected={isSelected}
                  onPointerDown={(e) => handlePointerDown(e, r, c)}
                  onPointerUp={() => handlePointerUp(r, c)}
                  className={[
                    'relative flex items-center justify-center rounded-[7px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#D99B38]',
                    cell.frost > 0
                      ? 'bg-[#2B3F59]/80 border border-[#93C5FD]/50 shadow-[inset_0_0_12px_rgba(147,197,253,0.28)]'
                      : checkerboard
                        ? 'bg-[#141F31]/90 hover:bg-[#1B2A41]'
                        : 'bg-[#101928]/90 hover:bg-[#18263C]',
                    isSelected
                      ? 'ring-2 ring-[#D99B38] bg-[#243248] shadow-[0_0_16px_rgba(217,155,56,0.45)] z-10'
                      : '',
                    !isSelected && isFocused ? 'ring-1 ring-[#E2C894]/45' : '',
                    hinted ? 'animate-hint-pulse z-10' : '',
                    invalid ? 'animate-invalid-shake' : '',
                  ].join(' ')}
                >
                  {/* Frosted quartz crystalline inlay overlay */}
                  {cell.frost > 0 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[2px] rounded-[5px] border border-white/25 bg-gradient-to-br from-[#DBEAFE]/20 via-transparent to-[#93C5FD]/15"
                    />
                  )}

                  {tile && (
                    <motion.div
                      key={tile.id}
                      layout="position"
                      initial={
                        tile.isNew || tile.dropRows > 0
                          ? {
                              y: -Math.max(tile.dropRows, 1) * 58,
                              opacity: tile.isNew ? 0.35 : 1,
                              scale: tile.special !== 'none' && tile.dropRows === 0 ? 0.65 : 1,
                            }
                          : false
                      }
                      animate={{
                        y: 0,
                        opacity: clearing ? 0 : 1,
                        scale: clearing ? 1.24 : isSelected ? 1.09 : 1,
                      }}
                      transition={{
                        y: {
                          type: 'spring',
                          stiffness: 420,
                          damping: 30,
                          mass: 0.72,
                        },
                        scale: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
                        opacity: { duration: 0.15 },
                        layout: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
                      }}
                      className="flex h-full w-full items-center justify-center pointer-events-none"
                    >
                      <GemTile
                        gem={tile.gem}
                        special={tile.special}
                        customEmblemUrl={customEmblemUrl}
                      />
                    </motion.div>
                  )}
                </button>
              );
            })
          )}

          {/* Jewel shard particle canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full rounded-[10px] z-20"
          />

          {/* Floating score & cascade callouts */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-30">
            {callouts.map((c) => (
              <div
                key={c.id}
                style={{
                  left: `${((c.col + 0.5) / BOARD_SIZE) * 100}%`,
                  top: `${((c.row + 0.5) / BOARD_SIZE) * 100}%`,
                }}
                className="absolute animate-float-score text-center whitespace-nowrap"
              >
                <div
                  className={`font-mono text-sm sm:text-base font-semibold tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                    c.accent ? 'text-[#FDE68A]' : 'text-[#F4F1EA]'
                  }`}
                >
                  {c.text}
                </div>
                {c.subtext && (
                  <div className="text-[11px] font-semibold tracking-wide text-[#FBBF24] drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]">
                    {c.subtext}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
