// Practice records live in localStorage, so they are per browser.

export type Record = {
  passed: boolean;
  attempts: number;
  /** Fastest passing run, in seconds. */
  bestSeconds?: number;
  lastAt: string;
};

export type Progress = { [problemId: string]: Record };

const PROGRESS_KEY = "lcp:progress";
const codeKey = (id: string) => "lcp:code:" + id;

const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Raw JSON string, so useSyncExternalStore gets a stable snapshot. */
export const getProgressSnapshot = () => localStorage.getItem(PROGRESS_KEY) ?? "{}";
export const getServerSnapshot = () => "{}";

export function parseProgress(snapshot: string): Progress {
  try {
    return JSON.parse(snapshot) as Progress;
  } catch {
    return {};
  }
}

export function recordAttempt(id: string, passed: boolean, seconds: number) {
  const progress = parseProgress(getProgressSnapshot());
  const previous = progress[id];
  const best = passed ? Math.min(previous?.bestSeconds ?? Infinity, seconds) : previous?.bestSeconds;
  progress[id] = {
    passed: passed || Boolean(previous?.passed),
    attempts: (previous?.attempts ?? 0) + 1,
    bestSeconds: best,
    lastAt: new Date().toISOString(),
  };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  listeners.forEach((listener) => listener());
}

/** Quizzes share the progress store with problems under a prefixed id. */
export const quizRecordId = (quizId: string) => "quiz:" + quizId;

export const loadCode = (id: string) => localStorage.getItem(codeKey(id));
export const saveCode = (id: string, code: string) => localStorage.setItem(codeKey(id), code);
export const clearCode = (id: string) => localStorage.removeItem(codeKey(id));

export function formatSeconds(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes + ":" + String(seconds).padStart(2, "0");
}
