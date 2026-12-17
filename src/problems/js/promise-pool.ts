import type { Problem } from "../types";

export const jsPromisePool: Problem = {
  id: "js-promise-pool",
  title: "동시 실행 개수 제한 (Promise Pool)",
  category: "JavaScript 구현",
  minutes: 25,
  summary: "비동기 작업들을 최대 limit 개까지만 동시에 실행하는 runWithLimit 을 만든다.",
  requirements: [
    "runWithLimit(tasks, limit) 를 export 한다. tasks 는 Promise 를 돌려주는 함수의 배열이다.",
    "동시에 실행 중인 작업은 limit 개를 넘지 않는다. 처음에는 앞에서부터 limit 개를 시작한다.",
    "작업 하나가 끝나면 곧바로 다음 작업을 시작한다. 묶음 전체가 끝나기를 기다리지 않는다.",
    "모두 끝나면 결과 배열로 이행한다. 결과 순서는 tasks 순서와 같다.",
    "작업 하나가 실패하면 그 에러로 거부한다.",
    "tasks 가 비어 있으면 [] 로 이행한다.",
  ],
  reference: { label: "p-limit (GitHub)", url: "https://github.com/sindresorhus/p-limit" },
  starter: `export function runWithLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  return Promise.resolve([]);
}

const wait = (ms: number, value: number) => () =>
  new Promise<number>((r) => setTimeout(() => r(value), ms));

export default function App() {
  runWithLimit([wait(300, 1), wait(100, 2), wait(200, 3), wait(100, 4)], 2).then(console.log);
  return <p>콘솔을 확인하세요</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { runWithLimit } from "./App";

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

// 수동으로 끝낼 수 있는 작업 n 개. started 에 시작한 순서가 남는다.
function makeTasks(n: number) {
  const started: number[] = [];
  const jobs = Array.from({ length: n }, () => deferred<string>());
  let running = 0;
  let maxRunning = 0;
  const tasks = jobs.map((job, i) => () => {
    started.push(i);
    running += 1;
    maxRunning = Math.max(maxRunning, running);
    return job.promise.finally(() => {
      running -= 1;
    });
  });
  return { tasks, jobs, started, max: () => maxRunning };
}

test("처음에는 limit 개만 시작한다", async () => {
  const { tasks, started } = makeTasks(5);
  runWithLimit(tasks, 2);
  await flush();
  expect(started).toEqual([0, 1]);
});

test("하나가 끝나면 곧바로 다음 작업을 시작한다", async () => {
  const { tasks, jobs, started } = makeTasks(4);
  runWithLimit(tasks, 2);
  await flush();
  jobs[1].resolve("b");
  await flush();
  expect(started).toEqual([0, 1, 2]);
  jobs[2].resolve("c");
  await flush();
  expect(started).toEqual([0, 1, 2, 3]);
});

test("동시에 limit 개를 넘지 않고 결과는 tasks 순서다", async () => {
  const { tasks, jobs, max } = makeTasks(6);
  const result = runWithLimit(tasks, 3);
  for (const i of [2, 0, 4, 1, 5, 3]) {
    await flush();
    jobs[i].resolve("r" + i);
  }
  expect(await result).toEqual(["r0", "r1", "r2", "r3", "r4", "r5"]);
  expect(max()).toBe(3);
});

test("limit 이 작업 수보다 크면 모두 곧바로 시작한다", async () => {
  const { tasks, jobs, started } = makeTasks(3);
  const result = runWithLimit(tasks, 10);
  await flush();
  expect(started).toEqual([0, 1, 2]);
  jobs.forEach((job, i) => job.resolve("v" + i));
  expect(await result).toEqual(["v0", "v1", "v2"]);
});

test("하나가 실패하면 그 에러로 거부한다", async () => {
  const { tasks, jobs } = makeTasks(3);
  const result = runWithLimit(tasks, 2).then(
    () => "이행됨",
    (error) => error.message
  );
  await flush();
  jobs[1].reject(new Error("터짐"));
  expect(await result).toBe("터짐");
});

test("빈 배열이면 [] 로 이행한다", async () => {
  let value: unknown = null;
  runWithLimit([], 2).then((r) => {
    value = r;
  });
  await flush();
  expect(value).toEqual([]);
});
`,
  solution: `export function runWithLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = new Array(tasks.length);
    let next = 0;
    let done = 0;
    let failed = false;
    if (tasks.length === 0) return resolve(results);

    const startNext = () => {
      // After a failure the pool is already rejected; do not start the rest.
      if (failed || next >= tasks.length) return;
      const index = next++;
      // Promise.resolve().then(...) turns a task that throws synchronously into a rejection.
      Promise.resolve()
        .then(() => tasks[index]())
        .then(
          (result) => {
            results[index] = result;
            done += 1;
            if (done === tasks.length) resolve(results);
            else startNext();
          },
          (error) => {
            failed = true;
            reject(error);
          }
        );
    };

    for (let i = 0; i < Math.min(Math.max(limit, 1), tasks.length); i++) startNext();
  });
}

const wait = (ms: number, value: number) => () =>
  new Promise<number>((r) => setTimeout(() => r(value), ms));

export default function App() {
  runWithLimit([wait(300, 1), wait(100, 2), wait(200, 3), wait(100, 4)], 2).then(console.log);
  return <p>콘솔을 확인하세요</p>;
}
`,
};
