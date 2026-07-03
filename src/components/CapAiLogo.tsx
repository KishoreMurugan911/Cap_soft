import React from 'react';

interface CapAiLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'custom';
  customSize?: string;
  showText?: boolean;
  textClassName?: string;
  variant?: 'brand' | 'mono';
}

export const CapAiLogo: React.FC<CapAiLogoProps> = ({
  className = '',
  size = 'md',
  customSize = '',
  showText = false,
  textClassName = '',
  variant = 'brand'
}) => {
  const sizeMap = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
    custom: customSize
  };

  const selectedSize = sizeMap[size];

  // Colors:
  // Brand has a beautiful royal blue (#1d4ed8) style on light, vibrant cyan (#06b6d4) accents
  // Adapt dynamically for dark mode if monochrome/responsive is needed.
  const strokeColor = variant === 'mono' 
    ? 'currentColor' 
    : 'text-indigo-600 dark:text-indigo-400';

  const accentColor = variant === 'mono'
    ? 'currentColor'
    : 'text-purple-500 dark:text-purple-400';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`${selectedSize} relative flex-shrink-0 select-none`}>
        {/* The SVG Emblem based on the uploaded circular design */}
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Outer Ornamental Mandala Circle */}
          <circle
            cx="50"
            cy="48"
            r="44"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <circle
            cx="50"
            cy="48"
            r="40"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle
            cx="50"
            cy="48"
            r="36"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="1 3"
          />

          {/* Ornamental Inner Petals / Tech Accents to match user's image */}
          <path
            d="M 50 4 A 44 44 0 0 1 94 48 A 44 44 0 0 1 50 92 A 44 44 0 0 1 6 48 A 44 44 0 0 1 50 4 Z"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="20 10"
            opacity="0.3"
          />
          <path
            d="M 50 8 A 40 40 0 0 0 90 48 A 40 40 0 0 0 50 88 A 40 40 0 0 0 10 48 A 40 40 0 0 0 50 8 Z"
            className={accentColor}
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.5"
          />

          {/* Isometric 3D Wireframe Cube */}
          {/* Top Face */}
          <path
            d="M 50 36 L 68 45 L 50 54 L 32 45 Z"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.05"
          />
          {/* Left Face */}
          <path
            d="M 32 45 L 50 54 L 50 78 L 32 69 Z"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.1"
          />
          {/* Right Face */}
          <path
            d="M 50 54 L 68 45 L 68 69 L 50 78 Z"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.15"
          />

          {/* Inner core line for wireframe structure */}
          <line
            x1="50"
            y1="54"
            x2="50"
            y2="78"
            className={strokeColor}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />

          {/* Dispersing Digital Pixel Blocks / Tiny Rhombuses floating from top */}
          {/* Pixel 1 */}
          <path
            d="M 53 26 L 58 28.5 L 53 31 L 48 28.5 Z"
            className={accentColor}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.75"
            opacity="0.8"
          />
          {/* Pixel 2 */}
          <path
            d="M 61 20 L 66 22.5 L 61 25 L 56 22.5 Z"
            className={accentColor}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.5"
            opacity="0.6"
          />
          {/* Pixel 3 */}
          <path
            d="M 66 14 L 70 15.5 L 66 17 L 62 15.5 Z"
            className={strokeColor}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.5"
            opacity="0.4"
          />
          {/* Pixel 4 */}
          <path
            d="M 58 12 L 61 13.5 L 58 15 L 55 13.5 Z"
            className={accentColor}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.5"
            opacity="0.5"
          />
        </svg>
      </div>

      {showText && (
        <span className={`text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-indigo-600 dark:from-white dark:to-indigo-400 ${textClassName}`}>
          CAP AI
        </span>
      )}
    </div>
  );
};

export default CapAiLogo;
