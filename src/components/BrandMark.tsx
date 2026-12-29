import { useId } from "react";

interface Props {
  size?: "sm" | "md" | "lg";
  wordmark?: boolean;
}

// Original geometric mark: an everyday shopping tote holding a rising
// bar-and-line chart (everyday products you use -> understanding the market).
export default function BrandMark({ size = "md", wordmark = true }: Props) {
  const uid = useId();
  const bgId = `${uid}-bg`;
  const lineId = `${uid}-line`;
  const px = size === "lg" ? 38 : size === "sm" ? 26 : 30;
  return (
    <span className={`uf-brand uf-brand-${size}`}>
      <svg width={px} height={px} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="52%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#4338ca" />
          </linearGradient>
          <linearGradient id={lineId} x1="23" y1="36" x2="41" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="17" fill={`url(#${bgId})`} />
        <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="16.25" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1.5" />
        <path
          d="M23.5 23.5 V20 C23.5 14.75 27.3 11 32 11 C36.7 11 40.5 14.75 40.5 20 V23.5"
          stroke="#ffffff"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M19 22 H45 C46.8 22 48.2 23.35 48.4 25.1 L50.1 45.6 C50.4 48.8 47.9 51.5 44.7 51.5 H19.3 C16.1 51.5 13.6 48.8 13.9 45.6 L15.6 25.1 C15.8 23.35 17.2 22 19 22 Z"
          fill="#ffffff"
        />
        <rect x="21.8" y="40" width="5.2" height="7" rx="2" fill="#14b8a6" />
        <rect x="29.4" y="35" width="5.2" height="12" rx="2" fill="#0d9488" />
        <rect x="37" y="30.5" width="5.2" height="16.5" rx="2" fill="#4f46e5" />
        <path
          d="M24.2 35.8 L32 31 L39.8 26.2"
          stroke={`url(#${lineId})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="39.8" cy="26.2" r="2.5" fill="#f59e0b" />
      </svg>
      {wordmark && (
        <span className="uf-wordmark">
          usefolio<span className="uf-dot">.</span>
        </span>
      )}
    </span>
  );
}
