import React from 'react';
import { ALL_GEM_TYPES, GEM_METADATA } from '../game/types';
import { GemSvg, GemTile } from './GemTile';

interface RulesViewProps {
  onPlayNow: () => void;
}

export const RulesView: React.FC<RulesViewProps> = ({ onPlayNow }) => {
  return (
    <section className="mx-auto w-full max-w-[1100px] px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#D99B38] mb-2">
            Lapidary Handbook · Mechanics & Controls
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F1EA]">
            How to Play Relic Cascade
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#9AA6B8]">
            Swap adjacent gemstones to align three or more identical cuts. Chain cascading drops to multiply your score and forge high-impact lapidary relics.
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayNow}
          className="self-start sm:self-auto px-5 py-2.5 rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap shrink-0"
        >
          Play Board
        </button>
      </div>

      {/* Special Power-Ups */}
      <div className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
          01. Special Relics & Synergies
        </h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#121C2C] p-6">
            <div className="w-14 h-14 flex items-center justify-center rounded-lg bg-[#0B121E] border border-white/[0.06] mb-4">
              <GemTile gem="sapphire" special="line-h" sizeClass="w-11 h-11" />
            </div>
            <h3 className="text-base font-semibold text-[#F4F1EA]">Line Prism</h3>
            <p className="mt-1 text-xs font-mono text-[#D99B38]">Match 4 in a straight line</p>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9AA6B8]">
              Clears an entire row or column in a single sweep. Swap two Line Prisms together to fire a full Cross Beam.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#121C2C] p-6">
            <div className="w-14 h-14 flex items-center justify-center rounded-lg bg-[#0B121E] border border-white/[0.06] mb-4">
              <GemTile gem="topaz" special="bomb" sizeClass="w-11 h-11" />
            </div>
            <h3 className="text-base font-semibold text-[#F4F1EA]">Sunburst Bomb</h3>
            <p className="mt-1 text-xs font-mono text-[#D99B38]">Match 5+ in an L or T shape</p>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9AA6B8]">
              Detonates a 3×3 radius around the tile. Combine with a Line Prism for a 3-row and 3-column Mega Cross.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#121C2C] p-6">
            <div className="w-14 h-14 flex items-center justify-center rounded-lg bg-[#0B121E] border border-white/[0.06] mb-4">
              <GemTile gem="ruby" special="prism" sizeClass="w-11 h-11" />
            </div>
            <h3 className="text-base font-semibold text-[#F4F1EA]">Chromatic Star</h3>
            <p className="mt-1 text-xs font-mono text-[#D99B38]">Match 5 in a straight line</p>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9AA6B8]">
              Swap with any gem to clear every matching cut on the board. Swap two Chromatic Stars to clear the entire tray.
            </p>
          </div>
        </div>
      </div>

      {/* Six Gemstone Silhouettes */}
      <div className="mt-12 pt-10 border-t border-white/[0.08]">
        <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
          02. Six Distinct Gemstone Cuts
        </h2>
        <p className="mt-2 text-sm text-[#9AA6B8]">
          Each stone pairs a distinct geometric silhouette with a unique hue for effortless readability across every lighting condition.
        </p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {ALL_GEM_TYPES.map((gem) => {
            const meta = GEM_METADATA[gem];
            return (
              <div
                key={gem}
                className="rounded-xl border border-white/[0.08] bg-[#121C2C] p-4 flex flex-col items-center text-center"
              >
                <div className="w-12 h-12 mb-3">
                  <GemSvg gem={gem} />
                </div>
                <div className="text-sm font-semibold text-[#F4F1EA]">{meta.name}</div>
                <div className="text-xs text-[#9AA6B8] mt-0.5">{meta.shapeLabel}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls & Frosted Inlays */}
      <div className="mt-12 pt-10 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
            03. Frosted Stone Inlays
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#9AA6B8]">
            Later campaign stages feature pale quartz Frosted Wells beneath select tiles. Making a match directly over a frosted cell—or hitting it with a Line Prism or Sunburst Bomb—cracks the frost cleanly.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
            04. Touch, Mouse & Keyboard Controls
          </h2>
          <div className="mt-3 space-y-2 text-sm text-[#9AA6B8]">
            <p>
              <span className="text-[#F4F1EA] font-medium">Swipe or Click:</span> Drag any gem toward a neighbor, or click one gem and then click an adjacent gem.
            </p>
            <p>
              <span className="text-[#F4F1EA] font-medium">Keyboard:</span> Use Arrow Keys or WASD to move focus, Enter or Space to select and swap, H for a hint, and P to pause.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
