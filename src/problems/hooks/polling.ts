import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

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
        // 중지나 언마운트 뒤에 온 응답은 버리고 다음 호출도 예약하지 않는다.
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
  }, [running, fetchStatus]);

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
`;

const practical = `import { useEffect, useRef, useState } from "react";

type Props = { fetchStatus: () => Promise<string> };

// running 과 error 두 boolean 대신 한 값으로 둔다. '실행 중이면서 오류' 같은 상태가 생기지 않는다.
type Phase = "polling" | "stopped" | "done" | "error";

const INTERVAL = 2000;

export default function App({ fetchStatus }: Props) {
  const [status, setStatus] = useState("대기 중");
  const [phase, setPhase] = useState<Phase>("polling");
  // 부모가 인라인 함수를 넘겨도 폴링이 처음부터 다시 시작되지 않도록 최신 함수를 ref 로 읽는다.
  const latestFetch = useRef(fetchStatus);
  useEffect(() => {
    latestFetch.current = fetchStatus;
  });

  const polling = phase === "polling";

  useEffect(() => {
    if (!polling) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      try {
        const next = await latestFetch.current();
        if (cancelled) return;
        setStatus(next);
        if (next === "done") setPhase("done");
        else timer = setTimeout(poll, INTERVAL);
      } catch {
        if (cancelled) return;
        setPhase("error");
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling]);

  return (
    <div>
      {/* 상태가 바뀔 때만 스크린 리더가 조용히 읽는다. 같은 값이 다시 오면 읽지 않는다. */}
      <p data-testid="status" role="status">
        {status}
      </p>
      {/* 폴링 중일 때만 멈춘다. 오류나 완료 상태를 중지로 덮지 않는다. */}
      <button onClick={() => setPhase((p) => (p === "polling" ? "stopped" : p))}>중지</button>
      {phase === "error" && (
        <div role="alert">
          오류가 발생했습니다
          <button onClick={() => setPhase("polling")}>다시 시도</button>
        </div>
      )}
    </div>
  );
}
`;

const scalable = `import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "polling" | "stopped" | "done" | "error";
type Options<T> = { interval: number; isDone?: (data: T) => boolean };

// 작업 상태, 결제 확인, 배포 진행률처럼 '끝날 때까지 묻기'를 화면마다 다시 짜지 않도록 훅으로 뽑는다.
export function usePolling<T>(fetcher: () => Promise<T>, { interval, isDone }: Options<T>) {
  const [data, setData] = useState<T | null>(null);
  const [phase, setPhase] = useState<Phase>("polling");
  // 인라인으로 넘긴 함수들은 ref 로 최신 것을 읽는다. 렌더마다 폴링이 다시 시작되지 않는다.
  const latest = useRef({ fetcher, isDone });
  useEffect(() => {
    latest.current = { fetcher, isDone };
  });

  const polling = phase === "polling";

  useEffect(() => {
    if (!polling) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      try {
        const next = await latest.current.fetcher();
        if (cancelled) return;
        // T 가 함수여도 업데이터로 해석되지 않게 감싼다.
        setData(() => next);
        if (latest.current.isDone?.(next)) setPhase("done");
        else timer = setTimeout(poll, interval);
      } catch {
        if (cancelled) return;
        setPhase("error");
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling, interval]);

  const stop = useCallback(() => setPhase((p) => (p === "polling" ? "stopped" : p)), []);
  // 다시 시도와 재개는 같다. 바로 한 번 묻고 폴링을 이어 간다.
  const start = useCallback(() => setPhase("polling"), []);

  return { data, phase, stop, start };
}

type Props = { fetchStatus: () => Promise<string> };

export default function App({ fetchStatus }: Props) {
  const { data, phase, stop, start } = usePolling(fetchStatus, {
    interval: 2000,
    isDone: (status) => status === "done",
  });

  return (
    <div>
      <p data-testid="status" role="status">
        {data ?? "대기 중"}
      </p>
      <button onClick={stop}>중지</button>
      {phase === "stopped" && <button onClick={start}>재개</button>}
      {phase === "error" && (
        <div role="alert">
          오류가 발생했습니다
          <button onClick={start}>다시 시도</button>
        </div>
      )}
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 폴링, 완료, 실패, 중지, 정리를 모두 통과시켜야 할 때.",
      points: [
        "setInterval 대신 응답이 온 뒤 setTimeout 으로 다음 호출을 예약한다. 응답이 2초보다 늦어도 요청이 겹치지 않는다.",
        "폴링은 running 에 묶인 이펙트 하나다. 중지, 완료, 실패는 running 을 끄고, 이펙트 정리가 cancelled 를 켜고 예약된 타이머를 지운다.",
        "cancelled 를 응답 뒤에 확인한다. 중지를 누른 뒤 도착한 응답은 화면도 바꾸지 않고 다음 호출도 예약하지 않는다.",
        "다시 시도는 오류를 지우고 running 을 켠다. 이펙트가 다시 돌면서 바로 한 번 호출한다.",
        "뺀 것: fetchStatus 를 deps 에 넣어서 부모가 인라인 함수를 넘기면 부모가 렌더될 때마다 폴링이 처음부터 다시 시작된다. 면접에서는 '최신 함수를 ref 로 읽으면 된다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "부모가 fetchStatus 를 인라인 함수로 넘길 수 있고, 상태 조합이 늘어날 것이 보일 때.",
      points: [
        "running, error 두 boolean 대신 phase 하나로 둔다. polling, stopped, done, error 중 하나라서 불가능한 조합이 없다.",
        "중지는 폴링 중일 때만 stopped 로 바꾼다. 오류 화면에서 중지를 눌러도 오류 안내가 사라지지 않는다.",
        "fetchStatus 는 ref 로 최신 것을 읽고 이펙트 deps 는 polling 하나다. 부모가 다시 렌더되어도 폴링 간격이 흔들리지 않는다.",
        "상태 문구에 role=\"status\" 를 준다. 값이 바뀔 때만 조용히 읽고, 같은 값이 다시 오면 읽지 않는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "결제 확인, 배포 진행률처럼 '끝날 때까지 묻기'가 여러 화면에 생길 때.",
      points: [
        "usePolling 훅이 예약, 취소, 상태 전이를 맡고, 화면은 data 와 phase 로 그리기만 한다.",
        "끝났는지 판단은 isDone 으로 받는다. 'done' 문자열이든 진행률 100 이든 화면마다 다르게 줄 수 있다.",
        "stop, start 는 useCallback 으로 고정해 버튼이나 이펙트에 넘겨도 다시 실행되지 않는다. 중지한 뒤 '재개'도 같은 start 다.",
        "지금 과한 이유: 화면이 하나라서 훅으로 뽑아도 쓰는 곳이 없고, 제네릭과 ref 묶음이 읽기만 어렵게 한다.",
        "+ 로 바뀌는 조건: 같은 폴링이 두 화면 이상에 생길 때. 캐시, 탭이 숨겨지면 멈추기, 재시도 간격까지 필요하면 TanStack Query 의 refetchInterval 을 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "setInterval 로 2초마다 부르면 안 되나요?",
      answer:
        "응답이 2초보다 늦으면 이전 응답을 기다리는 동안 다음 요청이 나가서 요청이 쌓인다. 서버가 느릴수록 더 많이 보내게 되어 장애를 키우고, 응답 순서가 뒤바뀌면 옛 상태가 새 상태를 덮는다. 응답이 온 뒤 setTimeout 으로 예약하면 동시에 하나만 나가고, 간격은 '응답 뒤 2초'로 일정하다.",
    },
    {
      question: "중지를 눌렀는데 이미 보낸 요청의 응답이 오면 어떻게 되나요?",
      answer:
        "중지가 running(phase)을 바꾸면 이펙트 정리가 돌면서 cancelled 를 켠다. 응답이 와도 cancelled 를 보고 바로 돌아가서 상태를 바꾸지 않고 다음 호출도 예약하지 않는다. 요청 자체를 끊고 싶으면 fetchStatus 가 AbortSignal 을 받게 하고 정리에서 abort 한다.",
    },
    {
      question: "탭이 백그라운드에 있어도 계속 폴링해야 하나요?",
      answer:
        "대부분은 멈추는 게 맞다. 보지 않는 화면을 위해 서버에 요청할 이유가 없고, 브라우저도 숨겨진 탭의 타이머를 1초 이상으로 늦춘다. document 의 visibilitychange 를 구독해서 숨겨지면 예약을 지우고, 다시 보이면 바로 한 번 묻고 이어 간다. TanStack Query 의 refetchInterval 도 기본값으로 백그라운드에서 멈춘다.",
    },
    {
      question: "실패하면 바로 멈추는 대신 자동으로 다시 시도하면 안 되나요?",
      answer:
        "일시적인 네트워크 오류라면 자동 재시도가 낫다. 다만 같은 간격으로 계속 두드리면 장애 중인 서버를 더 괴롭히므로 1초, 2초, 4초처럼 간격을 늘리고(지수 백오프) 무작위 지터를 더해 여러 클라이언트가 한꺼번에 몰리지 않게 한다. 최대 횟수를 넘기면 지금처럼 멈추고 사용자에게 맡긴다. 404 나 권한 오류처럼 다시 해도 안 되는 실패는 바로 멈춘다.",
    },
    {
      question: "폴링 말고 다른 방법은 없나요?",
      answer:
        "서버가 지원하면 Server-Sent Events 나 WebSocket 으로 상태가 바뀔 때 서버가 알려 주는 편이 요청 수와 지연 모두 적다. 다만 연결 유지, 재연결, 프록시 설정 같은 운영 부담이 생긴다. 몇 분 안에 끝나는 작업 상태를 보는 정도라면 폴링이 가장 단순하고 어디서나 동작한다.",
    },
  ],
};
