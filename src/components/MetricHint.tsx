import { useState } from "react";

// Compact plain-language "What is this number?" toggle for metrics outside the 5 main decode tiles.
export default function MetricHint({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="metric-hint">
      <button
        type="button"
        className="metric-hint-btn"
        aria-expanded={open}
        aria-label={`What is ${label}?`}
        title={`What is ${label}?`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        ?
      </button>
      {open && (
        <span className="metric-hint-text" role="note">
          {text}
        </span>
      )}
    </span>
  );
}
