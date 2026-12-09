// Low-end devices (4 or fewer cores, or 4 GB of memory or less) get lighter versions of the
// heavier effects: the PCB board draws at 1x with fewer pulses, and the gallery's contact-sheet
// hover dims without desaturating. Browser-only; call after mount.
export function isLowEndDevice() {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
}
