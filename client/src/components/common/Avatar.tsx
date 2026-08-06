import React, { useState } from "react";

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    const w = parts[0];
    return (w[0] + (w[1] || w[0] || "")).toUpperCase().slice(0, 2);
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  return Math.abs(h);
}

const AVATAR_PALETTES = [
  "bg-brand-500 text-brand-900 dark:bg-brand-400 dark:text-brand-100",
  "bg-emerald-500 text-emerald-900 dark:bg-emerald-400 dark:text-emerald-100",
  "bg-violet-500 text-violet-900 dark:bg-violet-400 dark:text-sky-100",
  "bg-amber-500 text-amber-950 dark:bg-amber-400 dark:text-amber-100",
  "bg-sky-500 text-sky-950 dark:bg-sky-400 dark:text-sky-100",
  "bg-rose-500 text-rose-950 dark:bg-rose-400 dark:text-rose-100",
  "bg-teal-500 text-teal-950 dark:bg-teal-400 dark:text-teal-100",
  "bg-orange-500 text-orange-950 dark:bg-orange-400 dark:text-orange-100",
];

export interface AvatarProps {
  label: string;
  src?: string | null;
  seed?: string;
  size?: number;
  className?: string;
  alt?: string;
  showTooltip?: boolean;
}

const Avatar: React.FC<AvatarProps> = ({
  label,
  src,
  seed,
  size = 28,
  className = "",
  alt,
  showTooltip = true,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [hovered, setHovered] = useState(false);

  const safeLabel = label.trim() || "?";
  const paletteSeed = seed ?? safeLabel;
  const palette = AVATAR_PALETTES[hashSeed(paletteSeed) % AVATAR_PALETTES.length];
  const initials = getInitials(safeLabel);
  const showImage = Boolean(src) && src !== failedSrc;
  const fontSize = Math.max(10, Math.round(size * 0.38));

  return (
    <span
      className="relative inline-flex shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span
        className={`inline-flex shrink-0 items-center cursor-pointer justify-center overflow-hidden rounded-full font-semibold leading-none transition-transform duration-150 hover:scale-110 hover:z-10 ${showImage ? "" : palette} ${className}`}
        style={{ width: size, height: size, fontSize }}
        role="img"
        aria-label={alt ?? safeLabel}
      >
        {showImage ? (
          <img
            src={src!}
            alt={alt ?? safeLabel}
            className="h-full w-full object-cover"
            onError={() => src && setFailedSrc(src)}
          />
        ) : (
          <span aria-hidden className="select-none">
            {initials}
          </span>
        )}
      </span>

      {/* Tooltip */}
      {showTooltip && hovered && (
        <span
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs font-medium text-white shadow-lg dark:bg-neutral-700 z-50"
          role="tooltip"
        >
          {alt ?? safeLabel}
          <span className="z-50 absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-neutral-900 dark:border-t-neutral-700" />
        </span>
      )}
    </span>
  );
};

export default Avatar;
