import { switchTheme } from "../lib/theme";
import type { ReactNode } from "react";

function Icon({ size = 18, className, children }: { size?: number; className?: string; children: ReactNode }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const SearchIcon = () => <Icon size={20}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></Icon>;

export const CloseIcon = () => <Icon size={20}><path d="M6 6l12 12M18 6 6 18" /></Icon>;

export const AddIcon = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>;
export const AddedIcon = () => <Icon><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>;

export const BrowseIcon = () => (
  <Icon size={16}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Icon>
);

// Two companies on a balance.
export const CompareIcon = () => (
  <Icon size={20}><path d="M12 4v16M8 20h8M5 7h14" /><path d="M5 7 2.5 13.5a2.6 2.6 0 0 0 5 0L5 7ZM19 7l-2.5 6.5a2.6 2.6 0 0 0 5 0L19 7Z" /></Icon>
);

// A list of the day's products, with a pencil.
export const RoutineIcon = () => (
  <Icon size={20}><path d="m3 6 1.4 1.4L7 4.8M3 13l1.4 1.4L7 11.8M11 6h9M11 13h4M3 20h6" /><path d="m13 20.5.6-2.8 5.2-5.2a1.5 1.5 0 0 1 2.2 2.2l-5.2 5.2-2.8.6Z" /></Icon>
);

// A compass for stepping back to see the whole picture.
export const PictureIcon = () => (
  <Icon size={20}><circle cx="12" cy="12" r="9" /><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" /></Icon>
);

export function ThemeButton() {
  return (
    <button type="button" className="theme-btn" aria-label="Switch between light and dark" onClick={switchTheme}>
      <Icon className="sun"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></Icon>
      <Icon className="moon"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" /></Icon>
    </button>
  );
}
