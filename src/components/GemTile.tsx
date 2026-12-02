import React, { useState } from 'react';
import type { GemType, SpecialType } from '../game/types';

interface GemTileProps {
  gem: GemType;
  special: SpecialType;
  sizeClass?: string;
  customEmblemUrl?: string | null;
}

export const GemSvg: React.FC<{ gem: GemType; className?: string }> = ({
  gem,
  className = 'w-full h-full',
}) => {
  switch (gem) {
    case 'ruby':
      // Octagonal emerald-cut crimson ruby
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ruby-body" x1="12%" y1="10%" x2="88%" y2="90%">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="48%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </linearGradient>
            <linearGradient id="ruby-table" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFE4E6" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#F43F5E" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#9F1239" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <polygon
            points="20,7 44,7 57,20 57,44 44,57 20,57 7,44 7,20"
            fill="url(#ruby-body)"
            stroke="#FDA4AF"
            strokeWidth="1.5"
          />
          <polygon points="20,7 44,7 39,18 25,18" fill="#FFE4E6" fillOpacity="0.45" />
          <polygon points="7,20 20,7 25,18 18,25" fill="#FDA4AF" fillOpacity="0.3" />
          <polygon points="57,44 44,57 39,46 46,39" fill="#4C0519" fillOpacity="0.45" />
          <polygon
            points="25,18 39,18 46,25 46,39 39,46 25,46 18,39 18,25"
            fill="url(#ruby-table)"
            stroke="#FECDD3"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
          <polygon points="26,20 35,20 23,31" fill="#FFFFFF" fillOpacity="0.42" />
        </svg>
      );

    case 'sapphire':
      // Pear / teardrop royal sapphire
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="sapphire-body" x1="20%" y1="5%" x2="80%" y2="95%">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="45%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#172554" />
            </linearGradient>
            <linearGradient id="sapphire-inner" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <path
            d="M32 6 C37 18, 53 29, 53 41 C53 51.5, 43.8 58, 32 58 C20.2 58, 11 51.5, 11 41 C11 29, 27 18, 32 6 Z"
            fill="url(#sapphire-body)"
            stroke="#93C5FD"
            strokeWidth="1.5"
          />
          <path
            d="M32 16 C35.5 24, 44 31.5, 44 40 C44 46.5, 38.6 50.5, 32 50.5 C25.4 50.5, 20 46.5, 20 40 C20 31.5, 28.5 24, 32 16 Z"
            fill="url(#sapphire-inner)"
            stroke="#BFDBFE"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
          <path d="M32 8 L22 39 L32 23 Z" fill="#EFF6FF" fillOpacity="0.38" />
          <ellipse cx="26.5" cy="36" rx="3.2" ry="6.2" transform="rotate(-18 26.5 36)" fill="#FFFFFF" fillOpacity="0.45" />
        </svg>
      );

    case 'emerald':
      // Crisp vertical hexagon emerald
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="emerald-body" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="48%" stopColor="#059669" />
              <stop offset="100%" stopColor="#064E3B" />
            </linearGradient>
            <linearGradient id="emerald-table" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D1FAE5" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#10B981" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#065F46" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <polygon
            points="32,5 55,18.5 55,45.5 32,59 9,45.5 9,18.5"
            fill="url(#emerald-body)"
            stroke="#6EE7B7"
            strokeWidth="1.5"
          />
          <polygon points="32,5 55,18.5 45,24 32,16 19,24 9,18.5" fill="#A7F3D0" fillOpacity="0.32" />
          <polygon points="32,59 55,45.5 45,40 32,48 19,40 9,45.5" fill="#022C22" fillOpacity="0.42" />
          <polygon
            points="32,16 45,24 45,40 32,48 19,40 19,24"
            fill="url(#emerald-table)"
            stroke="#A7F3D0"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <polygon points="32,18 41,24 24,33 21,25" fill="#FFFFFF" fillOpacity="0.36" />
        </svg>
      );

    case 'topaz':
      // Four-point diamond lozenge golden topaz
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="topaz-body" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
            <linearGradient id="topaz-core" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#B45309" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <polygon
            points="32,5 59,32 32,59 5,32"
            fill="url(#topaz-body)"
            stroke="#FDE68A"
            strokeWidth="1.5"
          />
          <polygon points="32,5 59,32 45,32 32,19" fill="#FEF3C7" fillOpacity="0.36" />
          <polygon points="32,5 5,32 19,32 32,19" fill="#FFFBEB" fillOpacity="0.48" />
          <polygon points="32,59 59,32 45,32 32,45" fill="#78350F" fillOpacity="0.45" />
          <polygon
            points="32,18 46,32 32,46 18,32"
            fill="url(#topaz-core)"
            stroke="#FEF3C7"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
          <polygon points="32,20 39,27 25,31" fill="#FFFFFF" fillOpacity="0.5" />
        </svg>
      );

    case 'amethyst':
      // Shield / trillion violet amethyst
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="amethyst-body" x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#E9D5FF" />
              <stop offset="42%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>
            <linearGradient id="amethyst-core" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F3E8FF" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#A855F7" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#581C87" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <path
            d="M32 7 C43 7, 54 11, 57 18 C54 34, 43 49, 32 58 C21 49, 10 34, 7 18 C10 11, 21 7, 32 7 Z"
            fill="url(#amethyst-body)"
            stroke="#DDD6FE"
            strokeWidth="1.5"
          />
          <polygon
            points="32,16 47,22 32,48 17,22"
            fill="url(#amethyst-core)"
            stroke="#E9D5FF"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <polygon points="32,7 57,18 47,22 32,16" fill="#F3E8FF" fillOpacity="0.34" />
          <polygon points="32,7 7,18 17,22 32,16" fill="#FFFFFF" fillOpacity="0.4" />
          <polygon points="21,23 32,18 32,33" fill="#FFFFFF" fillOpacity="0.32" />
        </svg>
      );

    case 'pearl':
      // Luminous circular cabochon moonstone
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="pearl-body" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#F1F5F9" />
              <stop offset="72%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
            <radialGradient id="pearl-sheen" cx="30%" cy="26%" r="36%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="24.5"
            fill="url(#pearl-body)"
            stroke="#E2E8F0"
            strokeWidth="1.5"
          />
          <circle cx="32" cy="32" r="19" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
          <circle cx="25" cy="23" r="10.5" fill="url(#pearl-sheen)" />
          <path
            d="M21 43 C27 48, 39 48, 45 41"
            fill="none"
            stroke="#E2E8F0"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

export const GemTile: React.FC<GemTileProps> = ({
  gem,
  special,
  sizeClass = 'w-[82%] h-[82%]',
  customEmblemUrl,
}) => {
  const [emblemError, setEmblemError] = useState(false);

  if (special === 'prism') {
    const showCustomEmblem = Boolean(customEmblemUrl) && !emblemError;
    return (
      <div className={`relative flex items-center justify-center ${sizeClass}`}>
        <svg viewBox="0 0 64 64" className="w-full h-full animate-prism-spin" aria-hidden="true">
          <defs>
            <radialGradient id="prism-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="42%" stopColor="#F59E0B" />
              <stop offset="75%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#2563EB" />
            </radialGradient>
          </defs>
          <polygon
            points="32,3 39,21 57,15 47,32 57,49 39,43 32,61 25,43 7,49 17,32 7,15 25,21"
            fill="url(#prism-core)"
            stroke="#FEF3C7"
            strokeWidth="1.5"
          />
        </svg>
        <div className="absolute inset-[22%] rounded-full border border-[#FDE68A] bg-[#0F1724] overflow-hidden flex items-center justify-center shadow-inner">
          {showCustomEmblem ? (
            <img
              src={customEmblemUrl!}
              alt="Custom Chromatic Star emblem"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-3/5 h-3/5 rotate-45 bg-gradient-to-br from-[#FFFBEB] via-[#FDE68A] to-[#D97706] shadow-[0_0_10px_rgba(253,230,138,0.9)]" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center ${sizeClass}`}>
      <GemSvg gem={gem} className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.48)]" />

      {special === 'line-h' && (
        <div
          className="pointer-events-none absolute inset-x-[-6%] top-1/2 -translate-y-1/2 flex items-center justify-between"
          aria-hidden="true"
        >
          <span className="h-[3px] w-full rounded-full bg-gradient-to-r from-[#FEF3C7] via-[#FFFFFF] to-[#FEF3C7] shadow-[0_0_8px_rgba(254,243,199,0.95)]" />
          <svg
            viewBox="0 0 64 20"
            className="absolute inset-0 w-full h-5 -top-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          >
            <polyline points="11,4 3,10 11,16" fill="none" stroke="#FFFBEB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="53,4 61,10 53,16" fill="none" stroke="#FFFBEB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {special === 'line-v' && (
        <div
          className="pointer-events-none absolute inset-y-[-6%] left-1/2 -translate-x-1/2 flex flex-col items-center justify-between"
          aria-hidden="true"
        >
          <span className="w-[3px] h-full rounded-full bg-gradient-to-b from-[#FEF3C7] via-[#FFFFFF] to-[#FEF3C7] shadow-[0_0_8px_rgba(254,243,199,0.95)]" />
          <svg
            viewBox="0 0 20 64"
            className="absolute inset-0 h-full w-5 -left-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          >
            <polyline points="4,11 10,3 16,11" fill="none" stroke="#FFFBEB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="4,53 10,61 16,53" fill="none" stroke="#FFFBEB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {special === 'bomb' && (
        <div
          className="pointer-events-none absolute inset-[-5%] rounded-full border-2 border-[#FDE68A]/90 shadow-[0_0_12px_rgba(245,158,11,0.85),inset_0_0_10px_rgba(254,243,199,0.45)] flex items-center justify-center"
          aria-hidden="true"
        >
          <span className="w-3.5 h-3.5 rotate-45 border border-[#FFFBEB] bg-[#F59E0B]/85 shadow-[0_0_8px_rgba(255,251,235,0.95)]" />
        </div>
      )}
    </div>
  );
};
