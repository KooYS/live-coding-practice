import type { Problem } from "../types";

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
  solution: `import { useState } from "react";

type Props = {
  files: string[];
  upload: (name: string, onProgress: (percent: number) => void) => Promise<void>;
};

type Status = "대기" | number | "완료" | "실패";

export default function App({ files, upload }: Props) {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [started, setStarted] = useState(false);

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
`,
};
