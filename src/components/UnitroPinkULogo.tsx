import React from 'react';

interface UnitroPinkULogoProps {
  className?: string;
  size?: number | string;
  showGlow?: boolean;
}

export const UnitroPinkULogo: React.FC<UnitroPinkULogoProps> = ({
  className = 'w-6 h-6',
  size,
  showGlow = true,
}) => {
  const style = size ? { width: size, height: size } : undefined;
  const id = React.useId().replace(/:/g, '_');

  return (
    <svg
      viewBox="0 0 108 108"
      className={`shrink-0 ${className}`}
      style={style}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="UNITRO App Icon"
    >
      <defs>
        <linearGradient id={`borderGrad_${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ec4899" />
          <stop offset="50%" stopColor="#d946ef" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id={`archGrad_${id}`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#db2777" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
        {showGlow && (
          <filter id={`novaGlow_${id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        )}
      </defs>

      {/* Dark Rounded Container */}
      <rect width="108" height="108" rx="24" fill="#090514" />
      
      {/* Purple-to-Pink Glowing Border */}
      <rect
        x="3"
        y="3"
        width="102"
        height="102"
        rx="21"
        fill="none"
        stroke={`url(#borderGrad_${id})`}
        strokeWidth="3.5"
        strokeOpacity="0.9"
      />

      {/* Pink Horizon Curved Arc */}
      <path
        d="M26,80 C36,50 72,50 82,80 C72,60 36,60 26,80 Z"
        fill={`url(#archGrad_${id})`}
        filter={showGlow ? `url(#novaGlow_${id})` : undefined}
      />

      {/* White 4-Point Diamond Sparkle Star */}
      <path
        d="M54,22 C54,32 59,39 68,39 C59,39 54,46 54,56 C54,46 49,39 40,39 C49,39 54,32 54,22 Z"
        fill="#FFFFFF"
        filter={showGlow ? `url(#novaGlow_${id})` : undefined}
      />
    </svg>
  );
};

export const NovaSparkHorizonLogo = UnitroPinkULogo;
export const UnitroNovaSparkLogo = UnitroPinkULogo;


