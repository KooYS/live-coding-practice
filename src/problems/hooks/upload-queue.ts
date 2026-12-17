import type { Problem } from "../types";

const quick = `import { useState } from "react";

type Props = {
  files: string[];
  upload: (name: string, onProgress: (percent: number) => void) => Promise<void>;
};

type Status = "대기" | number | "완료" | "실패";

export default function App({ files, upload }: Props) {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [started, setStarted] = useState(false);

  // 함수형 업데이트라 두 업로드가 동시에 진행률을 보내도 서로의 값을 덮지 않는다.
  const setStatus = (name: string, status: Status) =>
    setStatuses((prev) => ({ ...prev, [name]: status }));

  function start() {
    setStarted(true);
    let next = 0;
    // 일꾼 2명이 큐에서 하나씩 꺼내 간다. 하나가 끝나면 그 일꾼이 바로 다음 것을 꺼낸다.
    async function worker() {
      while (next < files.length) {
        const name = files[next++];
        setStatus(name, 0);
        try {
          await upload(name, (percent) => setStatus(name, percent));
          setStatus(name, "완료");
        } catch {
          // 실패해도 이 일꾼은 멈추지 않고 다음 파일로 넘어간다.
          setStatus(name, "실패");
        }
      }
    }
    worker();
    worker();
  }

  const show = (status: Status = "대기") => (typeof status === "number" ? status + "%" : status);
  const allDone = files.every((name) => statuses[name] === "완료" || statuses[name] === "실패");

  return (
    <div>
      <button onClick={start} disabled={started}>
        업로드 시작
      </button>
      <ul>
        {files.map((name) => (
          <li key={name}>{name + ": " + show(statuses[name])}</li>
        ))}
      </ul>
      {started && allDone && <p>모두 끝났습니다</p>}
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

type Props = {
  files: string[];
  upload: (name: string, onProgress: (percent: number) => void) => Promise<void>;
};

type Status = "대기" | number | "완료" | "실패";

const CONCURRENCY = 2;

export default function App({ files, upload }: Props) {
  // 같은 이름의 파일이 두 개일 수 있으므로 이름이 아니라 위치(index)로 상태를 둔다.
  const [statuses, setStatuses] = useState<Record<number, Status>>({});
  const [started, setStarted] = useState(false);
  // 화면을 떠나면 아직 시작하지 않은 파일은 올리지 않는다.
  const leaving = useRef<AbortSignal | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller.signal;
    return () => controller.abort();
  }, []);

  const setStatus = (index: number, status: Status) =>
    setStatuses((prev) => ({ ...prev, [index]: status }));

  const setProgress = (index: number, percent: number) =>
    setStatuses((prev) =>
      // 끝난 뒤 늦게 온 진행률이 '완료'나 '실패'를 덮지 않게 한다.
      typeof prev[index] === "number"
        ? { ...prev, [index]: Math.min(100, Math.max(0, Math.round(percent))) }
        : prev
    );

  function start() {
    setStarted(true);
    // 누른 순간의 목록으로 큐를 고정한다.
    const queue = files.slice();
    const signal = leaving.current;
    let next = 0;
    async function worker() {
      while (next < queue.length && !signal?.aborted) {
        const index = next++;
        setStatus(index, 0);
        try {
          await upload(queue[index], (percent) => setProgress(index, percent));
          setStatus(index, "완료");
        } catch {
          setStatus(index, "실패");
        }
      }
    }
    for (let i = 0; i < Math.min(CONCURRENCY, queue.length); i++) worker();
  }

  const allDone = files.every((_, index) => statuses[index] === "완료" || statuses[index] === "실패");

  return (
    <div>
      <button onClick={start} disabled={started}>
        업로드 시작
      </button>
      <ul>
        {files.map((name, index) => {
          const status = statuses[index] ?? "대기";
          return (
            // 목록은 순서가 바뀌지 않으므로 위치를 key 로 써도 된다.
            <li key={index}>
              {name + ": " + (typeof status === "number" ? status + "%" : status)}
              {typeof status === "number" && (
                <progress value={status} max={100} aria-label={name + " 업로드 진행률"} />
              )}
            </li>
          );
        })}
      </ul>
      {/* 라이브 영역은 처음부터 두고 내용만 바꾼다. 끝나면 스크린 리더가 읽는다. */}
      <p role="status">{started && allDone ? "모두 끝났습니다" : ""}</p>
    </div>
  );
}
`;

const scalable = `import { useEffect, useReducer, useRef, useState } from "react";

type Props = {
  files: string[];
  upload: (name: string, onProgress: (percent: number) => void) => Promise<void>;
};

type Status =
  | { kind: "queued" }
  | { kind: "uploading"; percent: number }
  | { kind: "done" }
  | { kind: "failed" };

type Action =
  | { type: "start"; index: number }
  | { type: "progress"; index: number; percent: number }
  | { type: "finish"; index: number; ok: boolean }
  | { type: "requeue"; indexes: number[] };

const CONCURRENCY = 2;

// 파일마다의 상태 전이를 한곳에 모은다. 허용되지 않는 전이(끝난 뒤의 진행률 등)는 무시한다.
function reducer(state: Status[], action: Action): Status[] {
  const update = (index: number, from: Status["kind"], to: Status) =>
    state[index]?.kind === from ? state.map((s, i) => (i === index ? to : s)) : state;
  switch (action.type) {
    case "start":
      return update(action.index, "queued", { kind: "uploading", percent: 0 });
    case "progress": {
      const percent = Math.min(100, Math.max(0, Math.round(action.percent)));
      return update(action.index, "uploading", { kind: "uploading", percent });
    }
    case "finish":
      return update(action.index, "uploading", { kind: action.ok ? "done" : "failed" });
    case "requeue":
      return state.map((s, i) => (action.indexes.includes(i) && s.kind === "failed" ? { kind: "queued" } : s));
  }
}

// React 와 상관없는 동시성 제한 실행기다. 화면 없이 단위 테스트할 수 있다.
async function runPool<T>(items: T[], limit: number, work: (item: T) => Promise<void>, signal: AbortSignal) {
  let next = 0;
  // 자바스크립트는 단일 스레드라 next++ 사이에 다른 일꾼이 끼어들지 않는다.
  const worker = async () => {
    while (next < items.length && !signal.aborted) await work(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

const label = (status: Status) =>
  status.kind === "queued"
    ? "대기"
    : status.kind === "uploading"
      ? status.percent + "%"
      : status.kind === "done"
        ? "완료"
        : "실패";

export default function App({ files, upload }: Props) {
  // files 가 바뀌는 화면이라면 부모가 key 를 바꿔 새로 마운트한다.
  const [statuses, dispatch] = useReducer(reducer, files, (list) =>
    list.map((): Status => ({ kind: "queued" }))
  );
  const [started, setStarted] = useState(false);
  const leaving = useRef<AbortSignal | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller.signal;
    return () => controller.abort();
  }, []);

  function run(indexes: number[]) {
    const signal = leaving.current;
    if (signal === null) return;
    runPool(
      indexes,
      CONCURRENCY,
      async (index) => {
        dispatch({ type: "start", index });
        try {
          await upload(files[index], (percent) => dispatch({ type: "progress", index, percent }));
          dispatch({ type: "finish", index, ok: true });
        } catch {
          dispatch({ type: "finish", index, ok: false });
        }
      },
      signal
    );
  }

  function startAll() {
    setStarted(true);
    run(files.map((_, index) => index));
  }

  const failed = statuses.flatMap((s, index) => (s.kind === "failed" ? [index] : []));
  const settled = statuses.every((s) => s.kind === "done" || s.kind === "failed");

  function retryFailed() {
    dispatch({ type: "requeue", indexes: failed });
    run(failed);
  }

  return (
    <div>
      <button onClick={startAll} disabled={started}>
        업로드 시작
      </button>
      <ul>
        {files.map((name, index) => (
          <li key={index}>{name + ": " + label(statuses[index])}</li>
        ))}
      </ul>
      <p role="status">{started && settled ? "모두 끝났습니다" : ""}</p>
      {settled && failed.length > 0 && <button onClick={retryFailed}>실패한 파일 다시 올리기</button>}
    </div>
  );
}
`;

export const uploadQueue: Problem = {
  id: "upload-queue",
  title: "동시 2개 제한 업로드 큐",
  category: "이펙트와 비동기",
  minutes: 30,
  summary: "여러 파일을 한 번에 최대 2개씩 올리고, 진행률과 결과를 파일마다 보여 준다.",
  requirements: [
    "App 은 files(파일 이름 배열)와 upload(name, onProgress) 를 props 로 받는다. upload 는 끝나면 resolve, 실패하면 reject 되는 Promise 를 돌려주고, 도중에 onProgress(퍼센트 숫자) 를 부른다.",
    '파일마다 li 를 하나씩 순서대로 보여 준다. 내용은 "이름: 상태" 이고, 상태는 처음에 "대기" 다.',
    '"업로드 시작" 버튼을 누르면 files 순서대로 업로드한다. 동시에 진행되는 업로드는 최대 2개다. 누른 뒤에는 버튼을 disabled 로 둔다.',
    '업로드가 시작되면 상태는 "0%", onProgress(p) 가 오면 "p%" 가 된다. 성공하면 "완료", 실패하면 "실패" 다.',
    "하나가 끝나면(성공이든 실패든) 기다리던 다음 파일을 바로 시작한다.",
    '모든 파일이 끝나면 "모두 끝났습니다" 를 보여 준다.',
  ],
  starter: `type Props = {
  files: string[];
  upload: (name: string, onProgress: (percent: number) => void) => Promise<void>;
};

export default function App({ files, upload }: Props) {
  return (
    <div>
      <button>업로드 시작</button>
      <ul>
        {files.map((name) => (
          <li key={name}>{name + ": 대기"}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App from "./App";

type Job = { resolve: () => void; reject: (e: Error) => void; progress: (p: number) => void };

// 파일 이름마다 테스트가 진행률을 보내고 끝내거나 실패시킬 수 있다.
function server() {
  const jobs: Record<string, Job> = {};
  let active = 0;
  let maxActive = 0;
  const upload = fn(
    (name: string, onProgress: (p: number) => void) =>
      new Promise<void>((resolve, reject) => {
        active++;
        maxActive = Math.max(maxActive, active);
        const done = () => active--;
        jobs[name] = {
          resolve: () => (done(), resolve()),
          reject: (e) => (done(), reject(e)),
          progress: onProgress,
        };
      })
  );
  return {
    upload,
    maxActive: () => maxActive,
    progress: (name: string, p: number) => act(() => jobs[name].progress(p)),
    finish: (name: string) => act(async () => jobs[name].resolve()),
    fail: (name: string) => act(async () => jobs[name].reject(new Error("x"))),
  };
}

const FILES = ["a.png", "b.png", "c.png", "d.png"];
const rows = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const start = () => fireEvent.click(screen.getByRole("button", { name: "업로드 시작" }));

test("처음에는 모두 대기이고 업로드하지 않는다", () => {
  const s = server();
  render(<App files={FILES} upload={s.upload} />);
  expect(rows()).toEqual(["a.png: 대기", "b.png: 대기", "c.png: 대기", "d.png: 대기"]);
  expect(s.upload).toHaveBeenCalledTimes(0);
});

test("시작하면 앞의 2개만 업로드하고 버튼이 꺼진다", () => {
  const s = server();
  render(<App files={FILES} upload={s.upload} />);
  start();
  expect(s.upload).toHaveBeenCalledTimes(2);
  expect(rows()).toEqual(["a.png: 0%", "b.png: 0%", "c.png: 대기", "d.png: 대기"]);
  expect((screen.getByRole("button", { name: "업로드 시작" }) as HTMLButtonElement).disabled).toBe(true);
});

test("진행률을 보여 준다", () => {
  const s = server();
  render(<App files={FILES} upload={s.upload} />);
  start();
  s.progress("b.png", 40);
  expect(rows()[1]).toBe("b.png: 40%");
});

test("하나가 끝나면 다음 파일을 시작한다", async () => {
  const s = server();
  render(<App files={FILES} upload={s.upload} />);
  start();
  await s.finish("b.png");
  expect(rows()).toEqual(["a.png: 0%", "b.png: 완료", "c.png: 0%", "d.png: 대기"]);
  expect(s.upload).toHaveBeenCalledTimes(3);
});

test("실패해도 실패로 표시하고 다음 파일을 시작한다", async () => {
  const s = server();
  render(<App files={FILES} upload={s.upload} />);
  start();
  await s.fail("a.png");
  expect(rows()[0]).toBe("a.png: 실패");
  expect(rows()[2]).toBe("c.png: 0%");
});

test("동시에 2개를 넘지 않고, 모두 끝나면 안내한다", async () => {
  const s = server();
  render(<App files={FILES} upload={s.upload} />);
  start();
  expect(screen.queryByText("모두 끝났습니다")).toBeNull();
  await s.finish("a.png");
  await s.finish("c.png");
  await s.fail("b.png");
  expect(screen.queryByText("모두 끝났습니다")).toBeNull();
  await s.finish("d.png");
  expect(s.maxActive()).toBe(2);
  expect(s.upload).toHaveBeenCalledTimes(4);
  expect(rows()).toEqual(["a.png: 완료", "b.png: 실패", "c.png: 완료", "d.png: 완료"]);
  expect(screen.getByText("모두 끝났습니다")).toBeTruthy();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "30분 안에 동시 2개 제한, 진행률, 실패 처리를 모두 통과시켜야 할 때.",
      points: [
        "일꾼 두 개가 같은 next 를 공유하며 하나씩 꺼내 간다. 하나가 끝나면 그 일꾼이 곧바로 다음 파일을 꺼내므로 언제나 최대 2개가 진행된다.",
        "실패는 catch 로 잡아 '실패'로 표시하고 일꾼은 계속 돈다. 하나의 실패가 큐 전체를 멈추지 않는다.",
        "상태는 함수형 업데이트로 바꾼다. 두 업로드가 같은 순간에 진행률을 보내도 서로의 값을 덮지 않는다.",
        "'모두 끝났습니다'는 저장하지 않고 상태에서 계산한다.",
        "뺀 것: 같은 이름의 파일, 끝난 뒤 늦게 온 진행률, 화면을 떠난 뒤의 업로드. 면접에서는 '이름 대신 index 로 상태를 두고, 언마운트하면 남은 파일은 시작하지 않는다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 파일 선택기에 붙인다고 가정하고 같은 이름, 늦은 이벤트, 화면 이탈까지 챙겨야 할 때.",
      points: [
        "상태를 파일 이름이 아니라 위치(index)로 둔다. 다른 폴더의 photo.png 두 개를 올려도 상태가 섞이지 않는다.",
        "진행률은 업로드 중일 때만 반영하고 0~100 으로 자른다. 완료 뒤에 늦게 도착한 진행률 이벤트가 '완료'를 '100%'로 되돌리지 않는다.",
        "언마운트하면 AbortController 를 abort 하고, 일꾼은 다음 파일을 꺼내기 전에 signal 을 확인한다. 화면을 떠난 뒤 남은 파일이 계속 올라가지 않는다.",
        "진행률을 <progress> 로도 보여 주고 aria-label 을 붙인다. '모두 끝났습니다'는 처음부터 있는 role=\"status\" 영역에 넣어 스크린 리더가 읽는다.",
        "이미 시작한 업로드는 upload 가 signal 을 받지 않아 끊지 못한다. 실제 API 라면 signal 을 넘겨 XHR 을 abort 한다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "실패한 파일 다시 올리기, 취소, 일시정지처럼 파일별 상태 전이가 늘어날 때.",
      points: [
        "파일별 상태를 대기, 업로드 중, 완료, 실패의 유니온으로 두고 전이를 reducer 에 모은다. 허용되지 않는 전이(끝난 뒤의 진행률, 대기 중의 완료)는 reducer 가 무시한다.",
        "동시성 제한은 React 와 상관없는 runPool 함수로 뺐다. 화면 없이 '동시에 2개를 넘지 않는다'를 단위 테스트할 수 있다.",
        "실패한 파일만 다시 대기로 돌리고 같은 runPool 로 올린다. 새 기능이 reducer 의 action 하나와 버튼 하나로 끝난다.",
        "지금 과한 이유: 요구사항에는 재시도도 취소도 없어서, 상태 객체와 action 타입이 늘린 코드만큼 쓰이는 곳이 없다.",
        "+ 로 바뀌는 조건: 재시도, 취소, 우선순위가 생길 때. 큰 파일의 이어 올리기까지 필요하면 직접 만들지 않고 Uppy 나 tus 같은 업로드 라이브러리를 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "Promise.all 로 전부 한꺼번에 올리면 안 되나요?",
      answer:
        "파일이 많으면 대역폭을 나눠 써서 모든 파일이 함께 느려지고, 하나도 일찍 끝나지 않는다. HTTP/1.1 에서는 브라우저가 호스트당 연결을 6개 정도로 제한해서 나머지는 어차피 대기하고, 서버도 동시 요청을 한꺼번에 받는다. 동시 개수를 묶으면 앞의 파일부터 차례로 끝나서 사용자가 진행을 체감하고, 실패한 파일도 일찍 알 수 있다.",
    },
    {
      question: "두 일꾼이 같은 파일을 가져갈 위험은 없나요?",
      answer:
        "없다. 자바스크립트는 단일 스레드라 files[next++] 는 중간에 끊기지 않고 실행된다. 일꾼이 양보하는 지점은 await 뿐이고, 그때는 이미 next 를 올린 뒤다. 스레드가 있는 언어라면 락이 필요한 코드지만 여기서는 필요 없다.",
    },
    {
      question: "useEffect 에서 '진행 중이 2개 미만이면 다음 파일 시작'으로 짜면 어떤가요?",
      answer:
        "가능하지만 다루기 어렵다. 이펙트는 렌더가 끝난 뒤에 돌아서, 시작했다는 사실이 state 에 반영되기 전에는 같은 파일을 다시 고를 수 있다. 그래서 '이미 시작함' 표시를 ref 로 따로 들고 있어야 하고, StrictMode 개발 모드처럼 이펙트가 다시 실행되는 상황마다 두 번 시작하지 않는지 따져야 한다. 업로드를 시작하는 원인은 클릭과 이전 업로드의 끝이라는 사건이므로, 그 흐름 안(일꾼 루프)에서 바로 다음 파일을 시작하는 편이 단순하다.",
    },
    {
      question: "업로드 중에 화면을 떠나면 어떻게 되나요?",
      answer:
        "시간 안에 답안은 일꾼이 계속 돌아서 남은 파일까지 모두 올린다. 실무 품질 답안은 언마운트 때 abort 해서 다음 파일을 시작하지 않는다. 진행 중인 업로드까지 끊으려면 upload 가 AbortSignal 을 받아 요청을 취소해야 한다. 반대로 페이지를 옮겨도 업로드가 이어져야 하는 서비스라면 큐를 컴포넌트가 아니라 앱 전역의 store 나 서비스로 옮긴다.",
    },
    {
      question: "fetch 로 업로드 진행률을 받을 수 있나요?",
      answer:
        "fetch 에는 업로드 진행률 이벤트가 없다. 다운로드는 응답 body 를 스트림으로 읽어 셀 수 있지만, 보내는 쪽은 알려 주지 않는다. 업로드 진행률이 필요하면 XMLHttpRequest 의 upload.onprogress 를 쓴다. 그래서 axios 의 onUploadProgress 도 브라우저에서는 XHR 로 동작한다.",
    },
  ],
};
