import React from 'react';
import { IconConcept } from '../types';

interface IconCanvasProps {
  concept: IconConcept;
  size?: number;
  maskType?: 'squircle' | 'circle' | 'teardrop' | 'rounded-square' | 'none';
  showGrid?: boolean;
  glowEffect?: boolean;
  className?: string;
}

export const IconCanvas: React.FC<IconCanvasProps> = ({
  concept,
  size = 180,
  maskType = 'squircle',
  showGrid = false,
  glowEffect = true,
  className = '',
}) => {
  const getMaskClass = () => {
    switch (maskType) {
      case 'circle':
        return 'rounded-full';
      case 'teardrop':
        return 'rounded-[38%_38%_38%_4%]';
      case 'rounded-square':
        return 'rounded-xl';
      case 'squircle':
      default:
        return 'rounded-[28%]';
    }
  };

  const gradientId = `grad-${concept.id}`;
  const goldGradId = `gold-grad-${concept.id}`;
  const glowId = `glow-${concept.id}`;

  return (
    <div
      className={`relative flex items-center justify-center transition-all duration-300 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Background Soft Glow */}
      {glowEffect && (
        <div
          className="absolute inset-0 rounded-[30%] opacity-70 blur-xl pointer-events-none transition-all duration-500 group-hover:scale-110 group-hover:opacity-90"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${concept.accentColor} 0%, ${concept.primaryGradient[0]} 60%, transparent 100%)`,
          }}
        />
      )}

      {/* Main Adaptive Masked Container */}
      <div
        className={`relative w-full h-full overflow-hidden shadow-2xl transition-transform duration-300 group-hover:scale-[1.02] ${getMaskClass()}`}
        style={{
          background: `linear-gradient(135deg, ${concept.primaryGradient[0]} 0%, ${concept.primaryGradient[1]} 100%)`,
          border: '1px solid rgba(255, 255, 255, 0.15)',
        }}
      >
        {/* Subtle Diagonal Sheen Overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />

        {/* Optional Alignment Grid for M3 Adaptive Spec */}
        {showGrid && (
          <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 pointer-events-none opacity-20">
            {Array.from({ length: 36 }).map((_, i) => (
              <div key={i} className="border border-white/20" />
            ))}
            {/* Safe zone circle */}
            <div className="absolute inset-[16%] border-2 border-amber-400/50 rounded-full" />
          </div>
        )}

        {/* Vector SVG Graphic for Concept */}
        <svg
          viewBox="0 0 108 108"
          className="w-full h-full p-2 relative z-10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.8" />
            </linearGradient>

            <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* CONCEPT 1: The Neural Gateway */}
          {concept.id === 'concept-1' && (
            <g>
              {/* Outer Glow Halo */}
              <path
                d="M34,26 L34,60 C34,71.046 42.954,80 54,80 C65.046,80 74,71.046 74,60 L74,28 L60,28 L60,60 C60,63.314 57.314,66 54,66 C50.686,66 48,63.314 48,60 L48,26 Z"
                fill={`url(#${goldGradId})`}
                opacity="0.25"
                filter={`url(#${glowId})`}
              />
              {/* Primary U Track */}
              <path
                d="M32,26 C32,23.791 33.791,22 36,22 L44,22 C46.209,22 48,23.791 48,26 L48,58 C48,61.314 50.686,64 54,64 C57.314,64 60,61.314 60,58 L60,26 C60,23.791 61.791,22 64,22 L72,22 C74.209,22 76,23.791 76,26 L76,58 C76,70.15 66.15,80 54,80 C41.85,80 32,70.15 32,58 Z"
                fill={`url(#${gradientId})`}
              />
              {/* Gold Accent Circuit Trace */}
              <path
                d="M54,80 L54,88 M54,88 L46,94 M54,88 L62,94"
                stroke={`url(#${goldGradId})`}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Folded Document Corner Detail */}
              <path d="M76,22 L64,22 L76,34 Z" fill={`url(#${goldGradId})`} />
              {/* AI Neural Circuit Nodes */}
              <circle cx="54" cy="88" r="3.5" fill="#FDE047" filter={`url(#${glowId})`} />
              <circle cx="32" cy="26" r="2.5" fill="#38BDF8" />
              <circle cx="76" cy="26" r="2.5" fill="#FDE047" />
            </g>
          )}

          {/* CONCEPT 2: The Infinity Document */}
          {concept.id === 'concept-2' && (
            <g>
              <path
                d="M32,28 C32,24.686 34.686,22 38,22 L46,22 L46,58 C46,62.418 49.582,66 54,66 C58.418,66 62,62.418 62,58 L62,38 L76,24 L76,58 C76,70.15 66.15,80 54,80 C41.85,80 32,70.15 32,58 Z"
                fill={`url(#${gradientId})`}
              />
              {/* Overlapping Page Ribbon Fold */}
              <path
                d="M62,38 L76,24 L76,38 Z"
                fill={`url(#${goldGradId})`}
              />
              {/* Precision Laser Line */}
              <path
                d="M38,22 L70,22"
                stroke={`url(#${goldGradId})`}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="54" cy="66" r="3" fill="#FDE047" />
            </g>
          )}

          {/* CONCEPT 3: The Quantum Matrix */}
          {concept.id === 'concept-3' && (
            <g>
              {/* 4 Modular Interlocking Tiles */}
              <rect x="28" y="24" width="16" height="32" rx="6" fill={`url(#${gradientId})`} />
              <rect x="64" y="24" width="16" height="32" rx="6" fill={`url(#${gradientId})`} />
              <path
                d="M28,58 C28,72.359 39.641,84 54,84 C68.359,84 80,72.359 80,58 L64,58 C64,63.523 59.523,68 54,68 C48.477,68 44,63.523 44,58 Z"
                fill={`url(#${gradientId})`}
              />
              {/* Glowing Core Gem */}
              <circle cx="54" cy="54" r="8" fill={`url(#${goldGradId})`} filter={`url(#${glowId})`} />
              <polygon points="54,48 58,54 54,60 50,54" fill="#FFFFFF" />
            </g>
          )}

          {/* CONCEPT 4: The Prismatic Monolith */}
          {concept.id === 'concept-4' && (
            <g>
              {/* Beveled Metallic Gold U */}
              <path
                d="M34,24 L48,24 L48,58 C48,61.314 50.686,64 54,64 C57.314,64 60,61.314 60,58 L60,24 L74,24 L74,58 C74,69.046 65.046,78 54,78 C42.954,78 34,69.046 34,58 Z"
                fill={`url(#${goldGradId})`}
                filter={`url(#${glowId})`}
              />
              {/* Prism Light Ray Cuts */}
              <path d="M34,24 L48,24 L48,58 Z" fill="#FFFFFF" opacity="0.4" />
              <path d="M74,24 L60,24 L74,38 Z" fill="#1E3A8A" opacity="0.3" />
            </g>
          )}

          {/* CONCEPT 5: Material 3 Dual-Tone */}
          {concept.id === 'concept-5' && (
            <g>
              {/* Left Stem (Royal Navy) */}
              <path
                d="M30,24 L44,24 L44,58 C44,63.523 48.477,68 54,68 L54,82 C40.745,82 30,71.255 30,58 Z"
                fill="#60A5FA"
              />
              {/* Right Stem (Deep Violet) */}
              <path
                d="M64,24 L78,24 L78,58 C78,71.255 67.255,82 54,82 L54,68 C59.523,68 64,63.523 64,58 Z"
                fill={`url(#${goldGradId})`}
              />
              {/* Central AI Sparkle Star */}
              <path
                d="M54,34 C54,39 59,44 64,44 C59,44 54,49 54,54 C54,49 49,44 44,44 C49,44 54,39 54,34 Z"
                fill="#FFFFFF"
                filter={`url(#${glowId})`}
              />
            </g>
          )}

          {/* CONCEPT 6: Cyber Security Vault */}
          {concept.id === 'concept-6' && (
            <g>
              {/* Shield Outer Silhouette U */}
              <path
                d="M32,24 L46,24 L46,58 C46,62.418 49.582,66 54,66 C58.418,66 62,62.418 62,58 L62,24 L76,24 L76,58 C76,70.15 66.15,80 54,84 C41.85,80 32,70.15 32,58 Z"
                fill={`url(#${gradientId})`}
              />
              {/* Gold Lock Arc */}
              <path
                d="M42,24 C42,17.373 47.373,12 54,12 C60.627,12 66,17.373 66,24"
                stroke={`url(#${goldGradId})`}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="54" cy="52" r="4" fill="#38BDF8" />
            </g>
          )}

          {/* PURPLE x PINK CONCEPT 1: Quantum Synapse Loop */}
          {concept.id === 'pp-concept-1' && (
            <g>
              <path
                d="M28,54 C28,36 40,24 54,24 C68,24 80,36 80,54 C80,72 68,84 54,84 C40,84 28,72 28,54 Z"
                stroke="#EC4899"
                strokeWidth="12"
                fill="none"
                filter={`url(#${glowId})`}
              />
              <path
                d="M36,44 C44,32 64,32 72,44 C80,56 64,76 54,76 C44,76 28,56 36,44 Z"
                stroke="#FFFFFF"
                strokeWidth="6"
                fill="none"
                opacity="0.9"
              />
              {/* Soft White Core Spark */}
              <circle cx="54" cy="54" r="6" fill="#FFFFFF" filter={`url(#${glowId})`} />
              <polygon points="54,42 57,54 54,66 51,54" fill="#FFFFFF" />
            </g>
          )}

          {/* PURPLE x PINK CONCEPT 2: Hexa-Prism Matrix */}
          {concept.id === 'pp-concept-2' && (
            <g>
              <path
                d="M54,18 L84,35 L84,71 L54,88 L24,71 L24,35 Z"
                stroke="#EC4899"
                strokeWidth="7"
                fill="#7C3AED"
                fillOpacity="0.4"
              />
              <path
                d="M54,30 L72,40 L72,64 L54,74 L36,64 L36,40 Z"
                fill="#EC4899"
                filter={`url(#${glowId})`}
              />
              <polygon points="54,38 64,54 54,70 44,54" fill="#FFFFFF" opacity="0.95" />
            </g>
          )}

          {/* PURPLE x PINK CONCEPT 3: Nova Spark Horizon */}
          {concept.id === 'pp-concept-3' && (
            <g>
              {/* Outer Magenta Ambient Glow */}
              <path
                d="M20,80 C32,38 76,38 88,80 C74,52 34,52 20,80 Z"
                fill="#EC4899"
                opacity="0.6"
                filter={`url(#${glowId})`}
              />
              {/* Sweeping Parabolic Arch / Horizon Curve */}
              <path
                d="M20,80 C32,38 76,38 88,80 C74,52 34,52 20,80 Z"
                fill="#EC4899"
              />
              {/* Specular White Highlight Curve */}
              <path
                d="M24,76 C35,42 73,42 84,76"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.45"
              />
              {/* 4-Point AI Sparkle Star Core */}
              <path
                d="M54,18 C54,27 60,33 69,33 C60,33 54,39 54,48 C54,39 48,33 39,33 C48,33 54,27 54,18 Z"
                fill="#FFFFFF"
                filter={`url(#${glowId})`}
              />
            </g>
          )}

          {/* PURPLE x PINK CONCEPT 4: Helix Vector Shield */}
          {concept.id === 'pp-concept-4' && (
            <g>
              <path
                d="M26,24 C26,52 44,80 54,84 C48,60 38,36 26,24 Z"
                fill="#7C3AED"
                filter={`url(#${glowId})`}
              />
              <path
                d="M82,24 C82,52 64,80 54,84 C60,60 70,36 82,24 Z"
                fill="#EC4899"
                filter={`url(#${glowId})`}
              />
              <circle cx="54" cy="54" r="5" fill="#FFFFFF" />
            </g>
          )}

          {/* PURPLE x PINK CONCEPT 5: Orbital Prism Delta */}
          {concept.id === 'pp-concept-5' && (
            <g>
              <polygon points="54,18 86,80 22,80" fill="#7C3AED" opacity="0.8" />
              <polygon points="54,28 76,72 32,72" fill="#EC4899" opacity="0.9" />
              <polygon points="54,38 66,64 42,64" fill="#FFFFFF" opacity="0.95" />
            </g>
          )}

          {/* PURPLE x PINK CONCEPT 6: Monolithic Hyper-Cube */}
          {concept.id === 'pp-concept-6' && (
            <g>
              <path
                d="M54,20 L82,36 L82,70 L54,86 L26,70 L26,36 Z"
                stroke="#EC4899"
                strokeWidth="6"
                fill="none"
              />
              <rect
                x="42"
                y="42"
                width="24"
                height="24"
                rx="6"
                fill="#7C3AED"
                stroke="#FFFFFF"
                strokeWidth="2"
                filter={`url(#${glowId})`}
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
