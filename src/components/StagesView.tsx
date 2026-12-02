import React from 'react';
import { Check, Lock, Snowflake, Star } from 'lucide-react';
import { CAMPAIGN_STAGES } from '../game/levels';
import { GEM_METADATA, type StageDefinition } from '../game/types';
import { GemSvg } from './GemTile';

export interface StageProgress {
  completed: boolean;
  bestScore: number;
  stars: number;
}

interface StagesViewProps {
  progress: Record<number, StageProgress>;
  activeStageId: number;
  onSelectStage: (stage: StageDefinition) => void;
}

export const StagesView: React.FC<StagesViewProps> = ({
  progress,
  activeStageId,
  onSelectStage,
}) => {
  const completedCount = Object.values(progress).filter((p) => p.completed).length;

  return (
    <section className="mx-auto w-full max-w-[1160px] px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#D99B38] mb-2">
            Campaign Progression · {completedCount} of {CAMPAIGN_STAGES.length} Stages Cleared
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F1EA]">
            Lapidary Stages
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#9AA6B8]">
            Each stage introduces tighter move budgets, targeted gemstone cuts, and frosted quartz stone inlays. Clear a stage to unlock the next workbench.
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {CAMPAIGN_STAGES.map((stage) => {
          const stat = progress[stage.id];
          const prevStat = stage.id === 1 ? { completed: true } : progress[stage.id - 1];
          const unlocked = stage.id === 1 || Boolean(prevStat?.completed) || Boolean(stat?.completed);
          const isActive = activeStageId === stage.id;

          return (
            <div
              key={stage.id}
              className={`rounded-xl border p-6 flex flex-col justify-between transition-colors ${
                unlocked
                  ? isActive
                    ? 'border-[#D99B38]/60 bg-[#152236]'
                    : 'border-white/[0.08] bg-[#121C2C] hover:border-white/20'
                  : 'border-white/[0.05] bg-[#0F1724]/70 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-[#9AA6B8] tabular-nums">
                    Stage 0{stage.id} · {stage.moves} Moves
                  </span>

                  <div className="flex items-center gap-0.5" aria-label={`${stat?.stars ?? 0} of 3 stars`}>
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          (stat?.stars ?? 0) >= n
                            ? 'text-[#D99B38] fill-[#D99B38]'
                            : 'text-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h2 className="mt-2 font-display text-xl font-semibold text-[#F4F1EA]">
                  {stage.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#9AA6B8]">{stage.subtitle}</p>

                {/* Objectives list */}
                <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9AA6B8]">Target Score</span>
                    <span className="font-mono font-medium text-[#F4F1EA] tabular-nums">
                      {stage.targetScore.toLocaleString()}
                    </span>
                  </div>

                  {stage.objectives.map((obj, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-[#CBD5E1]">
                        {obj.kind === 'frost' ? (
                          <>
                            <Snowflake className="w-3.5 h-3.5 text-[#93C5FD]" />
                            <span>Frosted Wells</span>
                          </>
                        ) : (
                          <>
                            <span className="w-4 h-4 inline-block">
                              <GemSvg gem={obj.gem!} />
                            </span>
                            <span>{GEM_METADATA[obj.gem!].name}</span>
                          </>
                        )}
                      </span>
                      <span className="font-mono font-medium text-[#F4F1EA] tabular-nums">
                        {obj.target}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                <div className="text-xs text-[#9AA6B8] font-mono tabular-nums">
                  {stat?.completed ? (
                    <span className="inline-flex items-center gap-1 text-[#34D399]">
                      <Check className="w-3.5 h-3.5" />
                      Best {stat.bestScore.toLocaleString()}
                    </span>
                  ) : unlocked ? (
                    <span>Unlocked</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#64748B]">
                      <Lock className="w-3.5 h-3.5" />
                      Clear Stage 0{stage.id - 1}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectStage(stage)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    unlocked
                      ? 'bg-[#D99B38] hover:bg-[#E5AA4A] text-[#0B121E]'
                      : 'bg-white/[0.05] text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  {stat?.completed ? 'Replay' : 'Play Stage'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
