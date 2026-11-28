// Source files injected into every sandbox next to the user's /App.tsx.
// They run inside the Sandpack iframe, not in the Next.js app.
// Keep them free of backticks so they can live in template literals here.

/** /lcp.ts: tiny test API (test, expect, fn, fake timers) and the runner. */
export const LCP_TS = `type TestFn = () => void | Promise<void>;
export type TestResult = { name: string; ok: boolean; message?: string };

const w = window as any;
const registry: Map<string, TestFn> = (w.__lcpTests = w.__lcpTests || new Map());

export function test(name: string, run: TestFn) {
  registry.set(name, run);
}

type Mock<A extends any[], R> = ((...args: A) => R) & { calls: A[] };

export function fn<A extends any[] = any[], R = any>(impl?: (...args: A) => R): Mock<A, R> {
  const mock: any = (...args: A) => {
    mock.calls.push(args);
    return impl ? impl(...args) : undefined;
  };
  mock.calls = [];
  return mock;
}

function show(value: unknown): string {
  if (typeof value === "function") return "[함수]";
  if (value instanceof Node) return "[DOM 요소]";
  try {
    const json = JSON.stringify(value);
    return json === undefined ? String(value) : json;
  } catch {
    return String(value);
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function expect(actual: any) {
  const make = (negate: boolean) => {
    const check = (pass: boolean, message: string) => {
      if (pass === negate) throw new Error((negate ? "(not) " : "") + message);
    };
    const pair = (expected: unknown) => "기대: " + show(expected) + " / 실제: " + show(actual);
    return {
      toBe: (expected: unknown) => check(Object.is(actual, expected), pair(expected)),
      toEqual: (expected: unknown) => check(same(actual, expected), pair(expected)),
      toBeTruthy: () => check(Boolean(actual), "참이어야 하는데 실제: " + show(actual)),
      toBeFalsy: () => check(!actual, "거짓이어야 하는데 실제: " + show(actual)),
      toBeNull: () => check(actual === null, "null 이어야 하는데 실제: " + show(actual)),
      toContain: (item: unknown) => check(actual != null && actual.includes(item), show(actual) + " 안에 " + show(item) + " 이(가) 있어야 한다"),
      toHaveLength: (length: number) => check(actual != null && actual.length === length, "길이 기대: " + length + " / 실제: " + (actual == null ? show(actual) : actual.length)),
      toHaveBeenCalledTimes: (times: number) => check(actual.calls.length === times, "호출 횟수 기대: " + times + " / 실제: " + actual.calls.length),
      toHaveBeenCalledWith: (...args: unknown[]) => check(actual.calls.some((call: unknown[]) => same(call, args)), "인자 " + show(args) + " 로 호출되어야 한다. 실제 호출: " + show(actual.calls)),
    };
  };
  return { ...make(false), not: make(true) };
}

// Fake timers: a virtual clock for setTimeout / setInterval / Date.now.
// While they are on, advance time inside a synchronous act(() => advanceTimers(ms)).
const real = {
  setTimeout: window.setTimeout,
  clearTimeout: window.clearTimeout,
  setInterval: window.setInterval,
  clearInterval: window.clearInterval,
  now: Date.now,
};

type Timer = { at: number; run: () => void; every?: number };
let clock: { now: number; nextId: number; timers: Map<number, Timer> } | null = null;

export function useFakeTimers() {
  const c = { now: real.now.call(Date), nextId: 0, timers: new Map<number, Timer>() };
  clock = c;
  const add = (every: boolean) => (run: (...args: any[]) => void, ms = 0, ...args: any[]) => {
    const id = ++c.nextId;
    const delay = Math.max(every ? 1 : 0, Number(ms) || 0);
    c.timers.set(id, { at: c.now + delay, run: () => run(...args), every: every ? delay : undefined });
    return id;
  };
  const remove = (id?: number) => {
    if (id != null) c.timers.delete(id);
  };
  w.setTimeout = add(false);
  w.setInterval = add(true);
  w.clearTimeout = remove;
  w.clearInterval = remove;
  Date.now = () => c.now;
}

export function advanceTimers(ms: number) {
  const c = clock;
  if (!c) throw new Error("advanceTimers 전에 useFakeTimers 를 호출해야 한다");
  const end = c.now + ms;
  for (;;) {
    let nextId = -1;
    let next: Timer | null = null;
    c.timers.forEach((timer, id) => {
      if (timer.at <= end && (!next || timer.at < next.at)) {
        next = timer;
        nextId = id;
      }
    });
    if (!next) break;
    const timer = next as Timer;
    c.now = timer.at;
    if (timer.every) timer.at += timer.every;
    else c.timers.delete(nextId);
    timer.run();
  }
  c.now = end;
}

export function useRealTimers() {
  if (!clock) return;
  clock = null;
  w.setTimeout = real.setTimeout;
  w.setInterval = real.setInterval;
  w.clearTimeout = real.clearTimeout;
  w.clearInterval = real.clearInterval;
  Date.now = real.now;
}

const TIMEOUT_MS = 5000;

export async function runAll(cleanup: () => void): Promise<TestResult[]> {
  const results: TestResult[] = [];
  for (const [name, run] of Array.from(registry)) {
    try {
      await Promise.race([
        Promise.resolve().then(run),
        new Promise((_, reject) =>
          real.setTimeout.call(window, () => reject(new Error("5초 안에 끝나지 않았다")), TIMEOUT_MS)
        ),
      ]);
      results.push({ name, ok: true });
    } catch (error: any) {
      const message = String((error && error.message) || error).split("\\n\\n")[0];
      results.push({ name, ok: false, message: message.slice(0, 500) });
    } finally {
      useRealTimers();
      try {
        cleanup();
      } catch {}
    }
  }
  return results;
}
`;

/** /index.tsx: renders the preview and runs the tests when the host page bumps the version. */
export const INDEX_TSX = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { cleanup } from "@testing-library/react";
import "./styles.css";
import App from "./App";
import { runAll } from "./lcp";
import version from "./lcp-version";
import "./lcp-checks";

const w = window as any;
const container = document.getElementById("root")!;

function mount() {
  w.__lcpRoot = createRoot(container);
  w.__lcpRoot.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

function unmount() {
  if (w.__lcpRoot) w.__lcpRoot.unmount();
  w.__lcpRoot = null;
}

unmount();
mount();

// The host page asks for a grading run by bumping /lcp-version.ts, which rebundles
// and re-evaluates this file. window.name survives reloads of this frame, so a
// version is only ever graded once.
const lastRun = Number(window.name.replace("lcp:", "")) || 0;

if (version > 0 && version !== lastRun) {
  window.name = "lcp:" + version;
  // The preview is unmounted while tests run so that screen queries only see the test render.
  unmount();
  runAll(cleanup).then((results) => {
    mount();
    window.parent.postMessage({ type: "lcp-result", version, results }, "*");
  });
}
`;

export const SANDBOX_DEPENDENCIES = {
  "@testing-library/react": "^16.3.0",
  "@testing-library/dom": "^10.4.0",
};
