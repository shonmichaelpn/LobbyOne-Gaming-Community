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
    <div className="home-theme-control">
      <button
        className="home-nav-link home-theme-trigger"
        type="button"
        aria-expanded={isOpen}
        aria-controls="home-theme-menu"
        onClick={onToggle}
      >
        <Palette aria-hidden="true" />
        <span className="home-nav-label">Appearance</span>
        <span className="home-theme-current">{currentTheme.label}</span>
      </button>
      <div
        className={`home-theme-popover${isOpen ? " open" : ""}`}
        id="home-theme-menu"
        role="menu"
        aria-label="Choose theme"
      >
        <span className="home-theme-menu-title">Choose theme</span>
        {THEMES.map(({ value, label, color }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            className={`home-theme-option${currentTheme.value === value ? " active" : ""}`}
            style={{ "--theme-option-color": color } as CSSProperties}
            aria-checked={currentTheme.value === value}
            onClick={() => onSelect(value)}
          >
            <span className="home-theme-swatch" />
            <span>{label}</span>
            {currentTheme.value === value && (
              <span className="home-theme-check" aria-hidden="true">✓</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default ThemeMenu;
