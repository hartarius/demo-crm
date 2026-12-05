/** Province fill color by dealer count (brand-orange ramp). No Leaflet needed; importable on the server too. */
export const CHORO_STEPS: { min: number; color: string; label: string }[] = [
  { min: 10, color: "#ff7238", label: "10+" },
  { min: 5, color: "#ef4a10", label: "5–9" },
  { min: 3, color: "#b9380c", label: "3–4" },
  { min: 2, color: "#83290d", label: "2" },
  { min: 1, color: "#56200f", label: "1" },
];
export const EMPTY_FILL = "#222227";
export function choroColor(n: number) {
  return CHORO_STEPS.find((s) => n >= s.min)?.color ?? EMPTY_FILL;
}
