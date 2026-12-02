import React, { useState } from 'react';
import { Download, Image as ImageIcon, Loader2, Sparkles, Check, AlertCircle } from 'lucide-react';
import type {
  ImageAspectOption,
  ImageSizeOption,
  ImageTargetRole,
  StudioArtwork,
} from '../game/types';

interface ArtStudioProps {
  artworks: StudioArtwork[];
  activeBackdropId: string;
  activeEmblemId: string | null;
  onAddArtwork: (art: StudioArtwork) => void;
  onSelectBackdrop: (art: StudioArtwork) => void;
  onSelectEmblem: (art: StudioArtwork | null) => void;
  onReturnToGame: () => void;
}

const IMAGE_SIZES: Array<{ value: ImageSizeOption; label: string; detail: string }> = [
  { value: '1K', label: '1K', detail: 'Fast standard' },
  { value: '2K', label: '2K', detail: 'High detail' },
  { value: '4K', label: '4K', detail: 'Ultra print' },
];

const ROLE_OPTIONS: Array<{
  role: ImageTargetRole;
  aspect: ImageAspectOption;
  label: string;
  summary: string;
}> = [
  {
    role: 'backdrop',
    aspect: '16:9',
    label: 'Arena Backdrop',
    summary: '16:9 tabletop surface behind the Match-3 tray',
  },
  {
    role: 'emblem',
    aspect: '1:1',
    label: 'Star Emblem',
    summary: '1:1 crest inlaid inside 5-match Chromatic Stars',
  },
  {
    role: 'print',
    aspect: '4:3',
    label: 'Atelier Print',
    summary: '4:3 collector study for your studio gallery',
  },
];

const PROMPT_PRESETS: Array<{ title: string; role: ImageTargetRole; prompt: string }> = [
  {
    title: 'Lapis & Gold Leaf Tray',
    role: 'backdrop',
    prompt:
      'Top-down photograph of deep royal lapis lazuli stone inlaid with fine brushed brass geometric lines and subtle pyrite flecks, moody studio gallery lighting',
  },
  {
    title: 'Malachite & Mahogany',
    role: 'backdrop',
    prompt:
      'Top-down macro surface of dark polished malachite banded stone framed by oiled dark mahogany wood, serene warm directional museum light',
  },
  {
    title: 'Celestial Astrolabe Slate',
    role: 'backdrop',
    prompt:
      'Top-down antique dark slate astronomy table engraved with delicate golden celestial rings and compass arcs along the outer perimeter, uncluttered dark center',
  },
  {
    title: 'Sunburst Compass Crest',
    role: 'emblem',
    prompt:
      'Symmetrical antique gold and crimson enamel eight-point star medallion inlaid with tiny diamonds on dark velvet',
  },
];

export const ArtStudio: React.FC<ArtStudioProps> = ({
  artworks,
  activeBackdropId,
  activeEmblemId,
  onAddArtwork,
  onSelectBackdrop,
  onSelectEmblem,
  onReturnToGame,
}) => {
  const [prompt, setPrompt] = useState(PROMPT_PRESETS[0].prompt);
  const [imageSize, setImageSize] = useState<ImageSizeOption>('2K');
  const [role, setRole] = useState<ImageTargetRole>('backdrop');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [latestGenerated, setLatestGenerated] = useState<StudioArtwork | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const selectedRoleConfig = ROLE_OPTIONS.find((r) => r.role === role) ?? ROLE_OPTIONS[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned || isGenerating) return;

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cleaned,
          imageSize,
          aspectRatio: selectedRoleConfig.aspect,
          target: role,
        }),
      });

      const data = (await response.json()) as {
        imageUrl?: string;
        imageSize?: ImageSizeOption;
        aspectRatio?: ImageAspectOption;
        error?: string;
      };

      if (!response.ok || !data.imageUrl) {
        setErrorMessage(data.error ?? 'Could not generate image. Please try again.');
        return;
      }

      const shortTitle =
        cleaned.length > 42 ? `${cleaned.slice(0, 42).trim()}…` : cleaned;

      const created: StudioArtwork = {
        id: `gen-${Date.now()}`,
        title: shortTitle,
        prompt: cleaned,
        imageUrl: data.imageUrl,
        imageSize: data.imageSize ?? imageSize,
        aspectRatio: data.aspectRatio ?? selectedRoleConfig.aspect,
        role,
        createdAt: Date.now(),
      };

      onAddArtwork(created);
      setLatestGenerated(created);

      if (role === 'backdrop') {
        onSelectBackdrop(created);
      } else if (role === 'emblem') {
        onSelectEmblem(created);
      }
    } catch {
      setErrorMessage('Network error while contacting the studio image service. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (art: StudioArtwork) => {
    const link = document.createElement('a');
    link.href = art.imageUrl;
    link.download = `relic-cascade-${art.id}-${art.imageSize}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#D99B38] mb-2">
            High-Resolution Studio · gemini-3-pro-image-preview
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F1EA]">
            Craft Custom Board Art
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#9AA6B8]">
            Generate bespoke tabletop backdrops or Chromatic Star emblems in 1K, 2K, or 4K resolution and apply them directly to your Match-3 arena.
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToGame}
          className="self-start sm:self-auto px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-[#F4F1EA] hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
        >
          Return to Board
        </button>
      </div>

      {/* Main 2-column studio split */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Generator controls */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#121C2C] p-6 space-y-6"
        >
          <div>
            <label
              htmlFor="studio-prompt"
              className="block text-sm font-medium text-[#F4F1EA] mb-2"
            >
              Artwork Description
            </label>
            <textarea
              id="studio-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe a tabletop material, stone inlay, or gemstone emblem..."
              className="w-full rounded-lg border border-white/12 bg-[#0B121E] px-3.5 py-3 text-sm text-[#F4F1EA] placeholder:text-[#64748B] focus:border-[#D99B38] focus:outline-none transition-colors resize-none"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {PROMPT_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.prompt);
                    setRole(preset.role);
                  }}
                  className="text-xs text-[#9AA6B8] hover:text-[#F4F1EA] bg-[#1A2639] hover:bg-[#22324A] px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>

          {/* Explicit 1K / 2K / 4K Resolution Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#F4F1EA]">Image Resolution</span>
              <span className="font-mono text-xs text-[#9AA6B8] tabular-nums">
                Selected: {imageSize}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Image resolution size"
              className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#0B121E] p-1 border border-white/[0.07]"
            >
              {IMAGE_SIZES.map((opt) => {
                const active = imageSize === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setImageSize(opt.value)}
                    className={`rounded-md px-3 py-2 text-center transition-colors ${
                      active
                        ? 'bg-[#D99B38] text-[#0B121E] font-semibold'
                        : 'text-[#CBD5E1] hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="font-mono text-sm tabular-nums">{opt.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-[#0B121E]/80' : 'text-[#94A3B8]'
                      }`}
                    >
                      {opt.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Canvas Role / Aspect Ratio Selector */}
          <div>
            <span className="block text-sm font-medium text-[#F4F1EA] mb-2">
              Application Format
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#0B121E] p-1 border border-white/[0.07]">
              {ROLE_OPTIONS.map((opt) => {
                const active = role === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => setRole(opt.role)}
                    className={`rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#22324A] text-[#F4F1EA]'
                        : 'text-[#9AA6B8] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#9AA6B8]">{selectedRoleConfig.summary}</p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#F43F5E]/35 bg-[#4C0519]/40 p-3.5 text-xs leading-relaxed text-[#FECDD3]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FB7185]" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating || prompt.trim().length < 3}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#D99B38] hover:bg-[#E5AA4A] disabled:opacity-50 disabled:cursor-not-allowed px-5 py-3 text-sm font-semibold text-[#0B121E] transition-colors whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating {imageSize} Artwork…</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate {imageSize} Image</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Active Stage Preview & Latest Result */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#121C2C] p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
                {latestGenerated ? 'Latest Studio Generation' : 'Active Arena Surface'}
              </h2>
              <span className="font-mono text-xs text-[#9AA6B8] tabular-nums">
                {(latestGenerated ?? artworks.find((a) => a.id === activeBackdropId) ?? artworks[0])
                  ?.imageSize}{' '}
                ·{' '}
                {(latestGenerated ?? artworks.find((a) => a.id === activeBackdropId) ?? artworks[0])
                  ?.aspectRatio}
              </span>
            </div>

            {(() => {
              const previewArt =
                latestGenerated ??
                artworks.find((a) => a.id === activeBackdropId) ??
                artworks[0];
              const isBroken = brokenIds[previewArt.id];
              const isActiveBackdrop = activeBackdropId === previewArt.id;
              const isActiveEmblem = activeEmblemId === previewArt.id;

              return (
                <div>
                  <div className="relative overflow-hidden rounded-lg border border-white/[0.08] bg-[#0B121E] aspect-video flex items-center justify-center">
                    {!isBroken ? (
                      <img
                        src={previewArt.imageUrl}
                        alt={previewArt.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenIds((prev) => ({ ...prev, [previewArt.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-[#9AA6B8]">
                        <ImageIcon className="w-8 h-8 opacity-60" />
                        <span className="text-xs">{previewArt.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F1EA] truncate">
                        {previewArt.title}
                      </p>
                      <p className="text-xs text-[#9AA6B8] mt-0.5 line-clamp-1">
                        {previewArt.prompt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectBackdrop(previewArt)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActiveBackdrop
                            ? 'bg-[#D99B38]/20 text-[#FDE68A] border border-[#D99B38]/50'
                            : 'bg-[#1D2B42] text-[#F4F1EA] hover:bg-[#263854]'
                        }`}
                      >
                        {isActiveBackdrop && <Check className="w-3.5 h-3.5" />}
                        <span>{isActiveBackdrop ? 'Active Backdrop' : 'Apply Backdrop'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectEmblem(isActiveEmblem ? null : previewArt)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActiveEmblem
                            ? 'bg-[#D99B38]/20 text-[#FDE68A] border border-[#D99B38]/50'
                            : 'bg-[#1D2B42] text-[#F4F1EA] hover:bg-[#263854]'
                        }`}
                      >
                        {isActiveEmblem && <Check className="w-3.5 h-3.5" />}
                        <span>{isActiveEmblem ? 'Active Star Emblem' : 'Use as Star Emblem'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownload(previewArt)}
                        aria-label={`Download ${previewArt.title}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F4F1EA] hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Saved & Preset Tabletop Collection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#F4F1EA]">
                Studio Collection
              </h3>
              <span className="font-mono text-xs text-[#9AA6B8] tabular-nums">
                {artworks.length} {artworks.length === 1 ? 'surface' : 'surfaces'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {artworks.map((art) => {
                const isBackdrop = activeBackdropId === art.id;
                const isEmblem = activeEmblemId === art.id;
                const broken = brokenIds[art.id];

                return (
                  <div
                    key={art.id}
                    className={`rounded-xl border transition-colors overflow-hidden bg-[#121C2C] ${
                      isBackdrop
                        ? 'border-[#D99B38]/60'
                        : 'border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setLatestGenerated(art);
                        onSelectBackdrop(art);
                      }}
                      className="block w-full aspect-video bg-[#0B121E] overflow-hidden text-left"
                    >
                      {!broken ? (
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenIds((prev) => ({ ...prev, [art.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-200 hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-[#64748B]">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                    </button>

                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F4F1EA] truncate">{art.title}</p>
                        <p className="text-xs text-[#9AA6B8] font-mono tabular-nums mt-0.5">
                          {art.imageSize} · {art.aspectRatio}
                          {isBackdrop ? ' · Backdrop' : ''}
                          {isEmblem ? ' · Emblem' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectBackdrop(art)}
                        className="text-xs font-medium text-[#D99B38] hover:text-[#FDE68A] px-2 py-1 whitespace-nowrap shrink-0"
                      >
                        {isBackdrop ? 'Applied' : 'Use'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
