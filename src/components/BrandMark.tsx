import { useId } from "react";

interface Props {
  size?: "sm" | "md" | "lg";
  wordmark?: boolean;
}

// Original geometric mark: a "U" ribbon curving upward into a spark dot
// (everyday products -> understanding the companies behind them).
export default function BrandMark({ size = "md", wordmark = true }: Props) {
  const gradId = useId();
  const px = size === "lg" ? 36 : size === "sm" ? 24 : 28;
  return (
    <span className={`uf-brand uf-brand-${size}`}>
      <svg width={px} height={px} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="55%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${gradId})`} />
        <path
          d="M17 19v15c0 8.284 6.716 15 15 15 6.8 0 12.54-4.53 14.38-10.74L49 28"
          stroke="#ffffff"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27 32l5.5 5.5L43 25"
          stroke="#ffffff"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.38"
        />
        <circle cx="49" cy="21" r="4.5" fill="#fde68a" />
      </svg>
      {wordmark && (
        <span className="uf-wordmark">
          usefolio<span className="uf-dot">.</span>
        </span>
      )}
    </span>
  );
}
