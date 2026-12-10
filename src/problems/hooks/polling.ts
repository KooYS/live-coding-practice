import type { Problem } from "../types";

export const polling: Problem = {
  id: "polling",
  title: "작업 상태 폴링",
  category: "이펙트와 비동기",
  minutes: 25,
  summary: "응답이 올 때마다 2초 뒤 다시 묻는 폴링을 만들고, 끝나거나 실패하면 멈추고 다시 시도할 수 있게 한다.",
  requirements: [
    "App 은 fetchStatus() 를 props 로 받는다. 상태 문자열로 resolve 되거나 실패하면 reject 되는 Promise 를 돌려준다.",
    "화면에 나타나자마자 fetchStatus 를 한 번 호출한다. 응답이 온 뒤 2000ms 가 지나면 다시 호출한다. 응답을 기다리는 동안에는 새로 호출하지 않는다.",
    'data-testid="status" 요소에 마지막으로 받은 상태를 보여 준다. 아직 받은 게 없으면 "대기 중" 이다.',
    '상태가 "done" 이면 폴링을 멈춘다.',
    '요청이 실패하면 폴링을 멈추고 role="alert" 요소에 "오류가 발생했습니다" 와 "다시 시도" 버튼을 보여 준다. "다시 시도" 를 누르면 오류를 지우고 바로 다시 호출하며 폴링을 이어 간다.',
    '"중지" 버튼을 누르면 폴링을 멈춘다. 이미 보낸 요청의 응답이 와도 다음 호출을 예약하지 않는다.',
    "화면에서 사라지면 예약된 호출을 정리한다.",
  ],
  starter: `type Props = { fetchStatus: () => Promise<string> };

export default function App({ fetchStatus }: Props) {
  return (
    <div>
      <p data-testid="status">대기 중</p>
      <button>중지</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

// 호출된 순서대로 테스트가 답한다.
function server() {
  const pending: { resolve: (s: string) => void; reject: (e: Error) => void }[] = [];
  const fetchStatus = fn(() => new Promise<string>((resolve, reject) => pending.push({ resolve, reject })));
  const respond = (value: string) => act(async () => pending.shift()!.resolve(value));
  const fail = () => act(async () => pending.shift()!.reject(new Error("x")));
  return { fetchStatus, respond, fail };
}

const wait = (ms: number) => act(() => advanceTimers(ms));
const status = () => screen.getByTestId("status").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("나타나자마자 한 번 호출하고 처음에는 대기 중이다", () => {
  useFakeTimers();
  const { fetchStatus } = server();
  render(<App fetchStatus={fetchStatus} />);
  expect(fetchStatus).toHaveBeenCalledTimes(1);
  expect(status()).toBe("대기 중");
});

test("응답을 보여 주고 2초 뒤에 다시 호출한다", async () => {
  useFakeTimers();
  const { fetchStatus, respond } = server();
  render(<App fetchStatus={fetchStatus} />);
  await respond("running");
  expect(status()).toBe("running");
  wait(1999);
  expect(fetchStatus).toHaveBeenCalledTimes(1);
  wait(1);
  expect(fetchStatus).toHaveBeenCalledTimes(2);
  await respond("almost");
  expect(status()).toBe("almost");
});

test("응답을 기다리는 동안에는 새로 호출하지 않는다", () => {
  useFakeTimers();
  const { fetchStatus } = server();
  render(<App fetchStatus={fetchStatus} />);
  wait(10000);
  expect(fetchStatus).toHaveBeenCalledTimes(1);
});

test("done 이 오면 멈춘다", async () => {
  useFakeTimers();
  const { fetchStatus, respond } = server();
  render(<App fetchStatus={fetchStatus} />);
  await respond("done");
  wait(10000);
  expect(status()).toBe("done");
  expect(fetchStatus).toHaveBeenCalledTimes(1);
});

test("실패하면 멈추고 오류와 다시 시도 버튼을 보여 준다", async () => {
  useFakeTimers();
  const { fetchStatus, fail } = server();
  render(<App fetchStatus={fetchStatus} />);
  await fail();
  expect(screen.getByRole("alert").textContent).toContain("오류가 발생했습니다");
  wait(10000);
  expect(fetchStatus).toHaveBeenCalledTimes(1);
});

test("다시 시도하면 바로 호출하고 폴링을 이어 간다", async () => {
  useFakeTimers();
  const { fetchStatus, fail, respond } = server();
  render(<App fetchStatus={fetchStatus} />);
  await fail();
  click("다시 시도");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(fetchStatus).toHaveBeenCalledTimes(2);
  await respond("running");
  wait(2000);
  expect(fetchStatus).toHaveBeenCalledTimes(3);
});

test("중지하면 응답이 와도 다음 호출을 예약하지 않는다", async () => {
  useFakeTimers();
  const { fetchStatus, respond } = server();
  render(<App fetchStatus={fetchStatus} />);
  await respond("running");
  wait(2000);
  click("중지");
  await respond("running");
  wait(10000);
  expect(fetchStatus).toHaveBeenCalledTimes(2);
});

test("사라지면 예약된 호출을 정리한다", async () => {
  useFakeTimers();
  const { fetchStatus, respond } = server();
  const { unmount } = render(<App fetchStatus={fetchStatus} />);
  await respond("running");
  unmount();
  wait(10000);
  expect(fetchStatus).toHaveBeenCalledTimes(1);
});
`,
  solution: `import { useEffect, useState } from "react";

type Props = { fetchStatus: () => Promise<string> };

export default function App({ fetchStatus }: Props) {
  const [status, setStatus] = useState("대기 중");
  const [running, setRunning] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // setInterval 대신 응답이 온 뒤에 다음 호출을 예약해 요청이 겹치지 않게 한다.
    async function poll() {
      try {
        const next = await fetchStatus();
        if (cancelled) return;
        setStatus(next);
        if (next === "done") setRunning(false);
        else timer = setTimeout(poll, 2000);
      } catch {
        if (cancelled) return;
        setError(true);
        setRunning(false);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [running]);

  function retry() {
    setError(false);
    setRunning(true);
  }

  return (
    <div>
      <p data-testid="status">{status}</p>
      <button onClick={() => setRunning(false)}>중지</button>
      {error && (
        <div role="alert">
          오류가 발생했습니다
          <button onClick={retry}>다시 시도</button>
        </div>
      )}
    </div>
  );
}
`,
};
