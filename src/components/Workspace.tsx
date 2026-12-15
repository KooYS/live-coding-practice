"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SandpackCodeEditor,
  SandpackConsole,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
} from "@codesandbox/sandpack-react";
import type { Problem } from "@/problems/types";
import { INDEX_TSX, LCP_TS, SANDBOX_DEPENDENCIES } from "@/sandbox/runtime";
import { clearCode, formatSeconds, loadCode, recordAttempt, saveCode } from "@/lib/progress";

type TestResult = { name: string; ok: boolean; message?: string };
type Tab = "problem" | "code" | "preview" | "result";

const TABS: { id: Tab; label: string }[] = [
  { id: "problem", label: "문제" },
  { id: "code", label: "코드" },
  { id: "preview", label: "화면" },
  { id: "result", label: "결과" },
];

const USER_FILE = "/App.tsx";
const VERSION_FILE = "/lcp-version.ts";
const RUN_TIMEOUT_MS = 45000;

export default function Workspace({ problem }: { problem: Problem }) {
  // Remounting the provider is the simplest way to reset the editor and the sandbox.
  const [resetCount, setResetCount] = useState(0);
  const [initialCode, setInitialCode] = useState(() => loadCode(problem.id) ?? problem.starter);

  const reset = () => {
    if (!window.confirm("작성한 코드를 지우고 처음 상태로 되돌릴까요?")) return;
    clearCode(problem.id);
    setInitialCode(problem.starter);
    setResetCount((count) => count + 1);
  };

  return (
    <SandpackProvider
      key={resetCount}
      template="react-ts"
      theme="auto"
      files={{
        [USER_FILE]: initialCode,
        "/lcp-checks.tsx": { code: problem.tests, hidden: true },
        "/lcp.ts": { code: LCP_TS, hidden: true },
        "/index.tsx": { code: INDEX_TSX, hidden: true },
        [VERSION_FILE]: { code: "export default 0;\n", hidden: true },
      }}
      customSetup={{ dependencies: SANDBOX_DEPENDENCIES }}
      options={{
        activeFile: USER_FILE,
        visibleFiles: [USER_FILE],
        initMode: "immediate",
        recompileMode: "delayed",
        recompileDelay: 600,
      }}
      style={{ display: "contents" }}
    >
      <Session problem={problem} onReset={reset} />
    </SandpackProvider>
  );
}

function Session({ problem, onReset }: { problem: Problem; onReset: () => void }) {
  const { sandpack, listen } = useSandpack();
  const code = sandpack.files[USER_FILE].code;

  const [tab, setTab] = useState<Tab>("problem");
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timing, setTiming] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const savedCode = useRef(code);
  // Each grading run gets a number. Writing it to /lcp-version.ts makes the sandbox
  // rebundle with every pending edit and run the tests once for that number.
  const runNumber = useRef(0);
  const awaiting = useRef(0);
  // Sandpack drops file updates sent while the bundler is compiling, so a run
  // requested then is held until the bundler reports "done".
  const bundlerBusy = useRef(true);
  const runQueued = useRef(false);
  const runTimeout = useRef<number | undefined>(undefined);
  const elapsedRef = useRef(0);

  // Save edits, and start the clock on the first one.
  useEffect(() => {
    if (code === savedCode.current) return;
    savedCode.current = code;
    saveCode(problem.id, code);
    setTiming(true);
  }, [code, problem.id]);

  useEffect(() => {
    if (!timing) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timing]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== "lcp-result" || event.data.version !== awaiting.current) return;
      const iframe = previewRef.current?.querySelector("iframe");
      if (event.source !== iframe?.contentWindow) return;
      awaiting.current = 0;
      window.clearTimeout(runTimeout.current);
      const next = event.data.results as TestResult[];
      const passed = next.length > 0 && next.every((result) => result.ok);
      setResults(next);
      setRunning(false);
      if (passed) setTiming(false);
      recordAttempt(problem.id, passed, elapsedRef.current);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [problem.id]);

  useEffect(() => () => window.clearTimeout(runTimeout.current), []);

  const stopWaiting = (message: string) => {
    awaiting.current = 0;
    runQueued.current = false;
    window.clearTimeout(runTimeout.current);
    setRunning(false);
    setResults(null);
    setNotice(message);
  };

  // Code that does not compile never runs, so the sandbox cannot answer.
  // Sandpack prefixes some bundler errors with an unrelated TypeError text.
  const compileError =
    sandpack.error?.message.replace("Cannot assign to read only property 'message' of object '", "") ?? null;
  useEffect(() => {
    if (compileError && (awaiting.current || runQueued.current)) {
      stopWaiting("코드에 오류가 있어 채점하지 못했습니다.\n" + compileError);
    }
  }, [compileError]);

  const { updateFile } = sandpack;
  const requestRun = useCallback(() => {
    awaiting.current = ++runNumber.current;
    updateFile(VERSION_FILE, "export default " + awaiting.current + ";\n");
  }, [updateFile]);

  useEffect(
    () =>
      listen((message) => {
        if (message.type === "start") bundlerBusy.current = true;
        if (message.type !== "done") return;
        bundlerBusy.current = false;
        if (runQueued.current) {
          runQueued.current = false;
          requestRun();
        }
      }),
    [listen, requestRun]
  );

  const run = () => {
    setTab("result");
    setNotice(null);
    setRunning(true);
    if (bundlerBusy.current) runQueued.current = true;
    else requestRun();
    window.clearTimeout(runTimeout.current);
    runTimeout.current = window.setTimeout(
      () => stopWaiting("채점 결과를 받지 못했습니다. 화면 탭에 오류가 떠 있는지 확인하세요."),
      RUN_TIMEOUT_MS
    );
  };

  const revealSolution = () => {
    if (showSolution || window.confirm("풀이를 볼까요? 먼저 끝까지 풀어 보는 편이 좋습니다.")) {
      setShowSolution((shown) => !shown);
    }
  };

  const passedCount = results?.filter((result) => result.ok).length ?? 0;
  const allPassed = results !== null && results.length > 0 && passedCount === results.length;
  const overTime = elapsed > problem.minutes * 60;
  // On small screens the panels are stacked and the inactive ones are only made invisible.
  // display:none would leave the preview iframe without layout, breaking checks that measure elements.
  const panel = (id: Tab) =>
    "flex min-h-0 flex-col bg-background max-lg:absolute max-lg:inset-0 " +
    (tab === id ? "" : "max-lg:invisible");

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b border-black/10 px-3 py-2 dark:border-white/15">
        <Link href="/" className="shrink-0 text-sm text-neutral-500" aria-label="문제 목록으로">
          ← 목록
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{problem.title}</h1>
        <span
          className={"shrink-0 font-mono text-sm tabular-nums " + (overTime ? "text-red-600" : "")}
          aria-label="경과 시간"
        >
          {formatSeconds(elapsed)} / {problem.minutes}:00
        </span>
        <button
          onClick={run}
          disabled={running}
          className="shrink-0 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {running ? "채점 중" : "채점"}
        </button>
      </header>

      <nav className="grid grid-cols-4 border-b border-black/10 lg:hidden dark:border-white/15" aria-label="화면 전환">
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            aria-current={tab === item.id}
            className={
              "py-2.5 text-sm " +
              (tab === item.id ? "border-b-2 border-blue-600 font-semibold" : "text-neutral-500")
            }
          >
            {item.label}
            {item.id === "result" && results !== null && (
              <span className={"ml-1 " + (allPassed ? "text-green-600" : "text-red-600")}>
                {passedCount}/{results.length}
              </span>
            )}
          </button>
        ))}
      </nav>

      <main className="relative grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] lg:grid-rows-2">
        <section className={panel("problem") + " overflow-y-auto p-4 lg:row-span-2 lg:border-r lg:border-black/10 dark:lg:border-white/15"}>
          <p className="text-xs text-neutral-500">
            {problem.category} · 제한 {problem.minutes}분
          </p>
          <p className="mt-2 text-[15px] leading-relaxed">{problem.summary}</p>
          <h2 className="mt-5 text-sm font-semibold">요구사항</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
            {problem.requirements.map((requirement) => (
              <li key={requirement}>{requirement}</li>
            ))}
          </ol>
          {problem.reference && (
            <p className="mt-4 text-sm">
              참고:{" "}
              <a href={problem.reference.url} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                {problem.reference.label}
              </a>
            </p>
          )}
          <div className="mt-6 flex gap-2">
            <button onClick={onReset} className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20">
              처음부터 다시
            </button>
            <button onClick={revealSolution} className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20">
              {showSolution ? "풀이 숨기기" : "풀이 보기"}
            </button>
          </div>
          {showSolution && (
            <pre className="mt-3 overflow-x-auto rounded-md bg-neutral-100 p-3 font-mono text-xs leading-relaxed dark:bg-neutral-900">
              {problem.solution}
            </pre>
          )}
        </section>

        <section className={panel("code") + " lg:row-span-2 lg:border-r lg:border-black/10 dark:lg:border-white/15"}>
          <SandpackCodeEditor showLineNumbers wrapContent showTabs={false} style={{ flex: 1, minHeight: 0 }} />
        </section>

        <section ref={previewRef} className={panel("preview") + " lg:border-b lg:border-black/10 dark:lg:border-white/15"}>
          <SandpackPreview
            showOpenInCodeSandbox={false}
            showRefreshButton
            style={{ flex: 1, minHeight: 0 }}
          />
          {/* Sandpack sizes its console to fill the parent, so the wrapper sets the height. */}
          <div className="h-40 shrink-0 border-t border-black/10 dark:border-white/15">
            <SandpackConsole resetOnPreviewRestart style={{ height: "100%" }} />
          </div>
        </section>

        <section className={panel("result") + " overflow-y-auto p-4"} aria-live="polite">
          {notice && <p className="whitespace-pre-wrap text-sm text-red-600">{notice}</p>}
          {running && <p className="text-sm text-neutral-500">채점하는 중입니다...</p>}
          {!running && !notice && results === null && (
            <p className="text-sm text-neutral-500">위의 채점 버튼을 누르면 결과가 여기에 나옵니다.</p>
          )}
          {!running && results !== null && (
            <>
              <p className={"text-sm font-semibold " + (allPassed ? "text-green-600" : "text-red-600")}>
                {allPassed
                  ? "모두 통과 (" + formatSeconds(elapsed) + ")"
                  : results.length + "개 중 " + passedCount + "개 통과"}
              </p>
              <ul className="mt-3 space-y-2">
                {results.map((result) => (
                  <li key={result.name} className="text-sm leading-relaxed">
                    <span className={result.ok ? "text-green-600" : "text-red-600"}>
                      {result.ok ? "✓" : "✗"}
                    </span>{" "}
                    {result.name}
                    {result.message && (
                      <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded bg-red-50 p-2 font-mono text-xs text-red-800 dark:bg-red-950 dark:text-red-200">
                        {result.message}
                      </pre>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
