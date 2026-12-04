import type { CSSProperties } from "react";
import { Palette } from "lucide-react";

import { THEMES, type ThemeOption, type ThemeValue } from "@/constants/themes";

type ThemeMenuProps = {
  currentTheme: ThemeOption;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (value: ThemeValue) => void;
};

// The "Appearance" button + popover used in the desktop sidebar.
export function ThemeMenu({ currentTheme, isOpen, onToggle, onSelect }: ThemeMenuProps) {
  return (
    <div className="app-theme-control">
      <button
        className="app-nav-link app-theme-trigger"
        type="button"
        aria-expanded={isOpen}
        aria-controls="app-theme-menu"
        onClick={onToggle}
      >
        <Palette aria-hidden="true" />
        <span className="app-nav-label">Appearance</span>
        <span className="app-theme-current">{currentTheme.label}</span>
      </button>
      <div
        className={`app-theme-popover${isOpen ? " open" : ""}`}
        id="app-theme-menu"
        role="menu"
        aria-label="Choose theme"
      >
        <span className="app-theme-menu-title">Choose theme</span>
        {THEMES.map(({ value, label, color }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            className={`app-theme-option${currentTheme.value === value ? " active" : ""}`}
            style={{ "--theme-option-color": color } as CSSProperties}
            aria-checked={currentTheme.value === value}
            onClick={() => onSelect(value)}
          >
            <span className="app-theme-swatch" />
            <span>{label}</span>
            {currentTheme.value === value && (
              <span className="app-theme-check" aria-hidden="true">✓</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default ThemeMenu;
