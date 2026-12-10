import type { Problem } from "../types";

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
  solution: `export async function retry<T>(task: () => Promise<T>, retries: number, delay: number): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= retries) throw error;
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
`,
};
