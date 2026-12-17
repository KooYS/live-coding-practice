import type { Problem } from "../types";

const basic = `export async function retry<T>(task: () => Promise<T>, retries: number, delay: number): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      // return await, not return: without await a rejection skips this catch.
      return await task();
    } catch (error) {
      if (attempt >= retries) throw error;
      // 0th retry waits delay, then delay * 2, delay * 4, ...
      await new Promise((resolve) => setTimeout(resolve, delay * 2 ** attempt));
    }
  }
}

let count = 0;
const flaky = () => (++count < 3 ? Promise.reject(new Error("실패 " + count)) : Promise.resolve("성공"));

export default function App() {
  retry(flaky, 5, 100).then(console.log, console.error);
  return <p>콘솔을 확인하세요</p>;
}
`;

const practical = `type RetryOptions = {
  /** Return false for errors that will not go away by waiting, e.g. 400 or 401. */
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  /** Full jitter: wait a random time in [0, backoff], so many clients do not retry in step. */
  jitter?: boolean;
  /** Upper bound for one wait. */
  maxDelay?: number;
  /** Stops waiting and gives up, e.g. when the component unmounts. */
  signal?: AbortSignal;
};

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function retry<T>(
  task: (attempt: number) => Promise<T>,
  retries: number,
  delay: number,
  { shouldRetry = () => true, jitter = false, maxDelay = Infinity, signal }: RetryOptions = {}
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    try {
      // The attempt number lets the task log it or pass it on, e.g. as a header.
      return await task(attempt);
    } catch (error) {
      if (attempt >= retries || !shouldRetry(error, attempt)) throw error;
      const backoff = Math.min(delay * 2 ** attempt, maxDelay);
      await sleep(jitter ? Math.random() * backoff : backoff, signal);
    }
  }
}

class HttpError extends Error {
  constructor(public status: number) {
    super("HTTP " + status);
  }
}

// fetch only rejects on network errors, so an error status has to be turned into a throw.
async function getJson(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}

const isTemporary = (error: unknown) =>
  !(error instanceof HttpError) || error.status === 429 || error.status >= 500;

export default function App() {
  const load = () => {
    const controller = new AbortController();
    retry(() => getJson("/api/user", controller.signal), 3, 300, {
      jitter: true,
      shouldRetry: isTemporary,
      signal: controller.signal,
    }).then(console.log, console.error);
  };
  return <button onClick={load}>불러오기</button>;
}
`;

export const jsRetry: Problem = {
  id: "js-retry",
  title: "지수 백오프 retry",
  category: "JavaScript 구현",
  minutes: 20,
  summary: "실패한 비동기 작업을 점점 늘어나는 간격으로 다시 시도하는 retry 를 만든다.",
  requirements: [
    "retry(task, retries, delay) 를 export 한다. task 는 Promise 를 돌려주는 함수다.",
    "task 를 곧바로 한 번 호출한다. 성공하면 그 값으로 이행한다.",
    "실패하면 기다렸다가 다시 호출한다. 기다리는 시간은 delay, delay * 2, delay * 4 ... 로 두 배씩 늘어난다.",
    "다시 시도하는 횟수는 최대 retries 번이다. 즉 task 는 최대 retries + 1 번 호출된다.",
    "마지막 시도까지 실패하면 마지막 에러로 거부한다.",
  ],
  reference: { label: "AWS: Exponential backoff and jitter", url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/" },
  starter: `export function retry<T>(task: () => Promise<T>, retries: number, delay: number): Promise<T> {
  return task();
}

let count = 0;
const flaky = () => (++count < 3 ? Promise.reject(new Error("실패 " + count)) : Promise.resolve("성공"));

export default function App() {
  retry(flaky, 5, 100).then(console.log, console.error);
  return <p>콘솔을 확인하세요</p>;
}
`,
  tests: `import { test, expect, fn, useFakeTimers, advanceTimers } from "./lcp";
import { retry } from "./App";

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

const failTimes = (n: number, value = "ok") => {
  let calls = 0;
  return fn(() => (++calls <= n ? Promise.reject(new Error("실패 " + calls)) : Promise.resolve(value)));
};

test("곧바로 성공하면 그 값으로 이행하고 한 번만 호출한다", async () => {
  useFakeTimers();
  const task = failTimes(0, "done");
  const result = retry(task, 3, 100);
  await flush();
  expect(task).toHaveBeenCalledTimes(1);
  expect(await result).toBe("done");
});

test("실패하면 delay 뒤에 다시 시도한다", async () => {
  useFakeTimers();
  const task = failTimes(1);
  const result = retry(task, 3, 100);
  await flush();
  expect(task).toHaveBeenCalledTimes(1);
  advanceTimers(99);
  await flush();
  expect(task).toHaveBeenCalledTimes(1);
  advanceTimers(1);
  await flush();
  expect(task).toHaveBeenCalledTimes(2);
  expect(await result).toBe("ok");
});

test("기다리는 시간이 두 배씩 늘어난다", async () => {
  useFakeTimers();
  const task = failTimes(3);
  const result = retry(task, 5, 100);
  await flush();
  expect(task).toHaveBeenCalledTimes(1);
  advanceTimers(100);
  await flush();
  expect(task).toHaveBeenCalledTimes(2);
  advanceTimers(199);
  await flush();
  expect(task).toHaveBeenCalledTimes(2);
  advanceTimers(1);
  await flush();
  expect(task).toHaveBeenCalledTimes(3);
  advanceTimers(399);
  await flush();
  expect(task).toHaveBeenCalledTimes(3);
  advanceTimers(1);
  await flush();
  expect(task).toHaveBeenCalledTimes(4);
  expect(await result).toBe("ok");
});

test("retries 번 다시 시도해도 실패하면 마지막 에러로 거부한다", async () => {
  useFakeTimers();
  const task = failTimes(100);
  const result = retry(task, 2, 50).then(
    () => "이행됨",
    (error) => error.message
  );
  await flush();
  advanceTimers(50);
  await flush();
  advanceTimers(100);
  await flush();
  expect(task).toHaveBeenCalledTimes(3);
  expect(await result).toBe("실패 3");
});

test("retries 가 0 이면 다시 시도하지 않는다", async () => {
  useFakeTimers();
  const task = failTimes(100);
  const result = retry(task, 0, 50).then(
    () => "이행됨",
    (error) => error.message
  );
  await flush();
  advanceTimers(1000);
  await flush();
  expect(task).toHaveBeenCalledTimes(1);
  expect(await result).toBe("실패 1");
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "20분 안에 요구사항(즉시 시도, 두 배씩 대기, 최대 횟수, 마지막 에러)을 통과시켜야 할 때.",
      points: [
        "for 루프 하나로 '시도 → 실패하면 기다림 → 다시 시도'를 쓴다. 재귀보다 흐름이 위에서 아래로 읽힌다.",
        "return await task() 로 써야 거부가 이 함수의 catch 로 들어온다. return task() 면 Promise 를 그대로 돌려줘서 catch 를 건너뛴다.",
        "대기 시간은 delay * 2 ** attempt 다. 첫 재시도는 delay, 그다음은 두 배씩 늘어난다.",
        "attempt 가 retries 에 닿으면 받은 에러를 그대로 던져서 마지막 에러로 거부된다.",
        "어떤 에러든 다시 시도하고 중간에 멈출 방법이 없다. 면접에서는 '영구 실패와 취소는 실무 옵션에서 다룬다'고 말한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "실제 API 요청에 붙일 때, 또는 '모든 에러를 재시도하나요?', '사용자가 화면을 떠나면요?'라는 질문이 나올 때.",
      points: [
        "shouldRetry 로 다시 시도할 에러를 고른다. 네트워크 오류, 5xx, 429 만 다시 시도하고 400, 401, 404 처럼 기다려도 안 바뀌는 에러는 바로 던진다.",
        "jitter 를 켜면 0 부터 backoff 사이에서 무작위로 기다린다(full jitter). 장애 뒤 모든 클라이언트가 같은 순간에 다시 몰리는 걸 막는다. 기본값은 꺼서 정확한 대기 시간을 요구하는 테스트를 지킨다.",
        "maxDelay 로 한 번 기다리는 시간의 상한을 둔다. 두 배씩 늘면 열 번째 재시도는 delay 의 512배를 기다린다.",
        "signal 이 abort 되면 기다리던 타이머를 지우고 바로 거부한다. 언마운트 뒤에 요청이 다시 나가지 않는다.",
        "fetch 는 404, 500 에도 거부하지 않는다. 예시처럼 res.ok 를 검사해 에러로 바꿔야 retry 가 실패를 알 수 있다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "왜 고정 간격이 아니라 지수 백오프인가요? 지터는 왜 필요한가요?",
      answer:
        "장애가 길어질수록 간격을 넓혀 회복 중인 서버에 부담을 덜 준다. 하지만 지수 백오프만 쓰면 같은 시각에 실패한 클라이언트들이 같은 시각에 다시 요청해서 몰림이 되풀이된다. 대기 시간에 무작위성을 섞으면 재시도가 시간축에 흩어진다. 참고 링크인 AWS 글이 여러 지터 방식을 비교하는데, full jitter 는 그중 가장 단순하면서 효과가 좋은 축에 든다.",
    },
    {
      question: "POST 요청도 자동으로 재시도해도 되나요?",
      answer:
        "조심해야 한다. 요청이 서버에서 처리됐는데 응답만 끊겼다면 재시도가 주문을 두 번 만든다. GET, PUT, DELETE 처럼 멱등한 요청만 자동 재시도하고, POST 는 서버가 지원하면 Idempotency-Key 헤더로 같은 요청임을 알려 중복 처리를 막는다.",
    },
    {
      question: "429 응답을 받으면 얼마나 기다려야 하나요?",
      answer:
        "서버가 Retry-After 헤더를 보냈으면 그 값(초 또는 HTTP 날짜)을 우선한다. 없으면 백오프 시간을 쓴다. shouldRetry 처럼 에러를 받아 대기 시간을 돌려주는 옵션을 하나 더 두면 된다.",
    },
    {
      question: "재귀로 구현하면 무엇이 다른가요?",
      answer:
        "retry(task, retries - 1, delay * 2) 처럼 남은 횟수와 다음 대기 시간을 넘기는 재귀도 짧고 맞다. await 뒤에는 호출 스택이 비워진 상태로 이어지므로 재시도 횟수만큼 스택이 쌓이지도 않는다. 다만 상태가 인자에 흩어져서 '지금 몇 번째 시도인지'를 로그나 shouldRetry 에 넘기기가 루프보다 번거롭다.",
    },
    {
      question: "React 에서 retry 를 쓸 때 주의할 점은?",
      answer:
        "컴포넌트가 사라진 뒤에도 재시도가 이어지면 필요 없는 요청이 나가고, 늦게 온 결과로 사라진 화면의 state 를 바꾸려 한다. useEffect 에서 AbortController 를 만들어 signal 을 넘기고 정리 함수에서 abort() 한다. 서버 상태를 TanStack Query 로 관리한다면 retry 와 retryDelay 옵션이 이미 있어서 직접 만들 필요가 없다.",
    },
  ],
};
