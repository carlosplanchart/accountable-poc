import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { currentMode, setMode } from "../lib/mode";

/** Switches between light and dark mode. */
export function ModeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(() => currentMode() === "dark");
  const Icon = dark ? Sun : Moon;
  const toggle = () => {
    setMode(dark ? "light" : "dark");
    setDark(!dark);
  };
  return (
    <button type="button" className={className} aria-pressed={dark} onClick={toggle}>
      <Icon size={20} strokeWidth={1.8} aria-hidden />
      Dark mode
    </button>
  );
}
