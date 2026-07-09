export type Status = {
  type: "info" | "success" | "error";
  message: string;
};

export type TransformMatrix = [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
];

/**
 * Metadata we attach to the stored Duck. The Storage API only stores a plain
 * string (max 1kb) as metadata, so we serialise this object to JSON.
 */
export type DuckMetadata = {
  note: string;
  scale: number;
  storedAt: string;
  sourceBytes: number;
};

/** Default storage keys used by the showcase. */
export const DUCK_KEY = "duck.glb";
export const NOTE_KEY = "notes/scratchpad.txt";

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
};
