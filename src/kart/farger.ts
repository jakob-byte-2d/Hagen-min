// Fargene en plante kan ha på kartet og i medaljongen (løftet fra 1.2).
export const PLANTEFARGER = ["#FFFFFF", "#B08A3E", "#A25F6B", "#C0392B", "#2E6FA8", "#7D4FA0", "#2F9E93", "#DD7A2E"] as const;
export const STANDARDFARGE = "#A25F6B";

// Leser en farge fra paletten i index.css (--color-<navn>). Kartet tegner på canvas
// og kan ikke bruke Tailwind-klasser, så det henter fargene herfra.
export function palett(navn: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${navn}`).trim();
}
