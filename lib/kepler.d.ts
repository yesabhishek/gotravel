/** The Kepler tracker (k.js). It loads after the page, so call it as window.kepler?.(). */
interface Window {
  kepler?: (name: string, details?: Record<string, string | number | boolean | null>) => void;
  keplerErrors?: { push: (error: unknown) => void };
}
