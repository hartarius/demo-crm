"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.setItem("demo-theme", dark ? "dark" : "light"); } catch {}
  }
  return (
    <button onClick={toggle} className="btn-ghost px-2" aria-label="Tema değiştir" type="button">
      <Sun className="hidden h-4 w-4 dark:block" />
      <Moon className="h-4 w-4 dark:hidden" />
    </button>
  );
}
