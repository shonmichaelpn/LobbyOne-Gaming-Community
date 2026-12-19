export type ThemeValue = "neon-blue" | "light" | "dark" | "neon-red";

export type ThemeOption = {
  value: ThemeValue;
  label: string;
  color: string;
};

export const THEMES: ThemeOption[] = [
  { value: "neon-blue", label: "Neon Purple", color: "linear-gradient(135deg, #7c3aed, #a855f7)" },
  { value: "light", label: "Light", color: "linear-gradient(135deg, #ffffff, #b9bdc9)" },
  { value: "dark", label: "Dark", color: "linear-gradient(135deg, #35363c, #999aa2)" },
  { value: "neon-red", label: "Neon Red", color: "linear-gradient(135deg, #ff304f, #ffb11b)" },
];

export const getThemeOption = (value: string | undefined): ThemeOption =>
  THEMES.find((option) => option.value === value) ?? THEMES[0];
