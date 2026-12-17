import type { Problem } from "../types";

const basic = `export async function runWithLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;

  // limit workers share one index. A worker takes the next task as soon as its
  // own task finishes, so no one waits for a whole batch.
  const worker = async () => {
    while (next < tasks.length) {
      // Read and bump in one step with no await in between, so two workers never take the same task.
      const index = next++;
      results[index] = await tasks[index]();
    }
  };

  // At least one worker, so limit 0 cannot leave the result empty; at most one per task.
  const count = Math.max(1, Math.min(limit, tasks.length));
  await Promise.all(Array.from({ length: count }, worker));
  return results;
}

const wait = (ms: number, value: number) => () =>
  new Promise<number>((r) => setTimeout(() => r(value), ms));

export default function App() {
  runWithLimit([wait(300, 1), wait(100, 2), wait(200, 3), wait(100, 4)], 2).then(console.log);
  return <p>콘솔을 확인하세요</p>;
}
`;

const practical = `export function runWithLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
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
`;

const queued = `// p-limit style: a limiter that tasks can join at any time, not only as one array.
export function createLimiter(limit: number) {
  const max = Math.max(1, limit);
  let active = 0;
  const queue: (() => void)[] = [];

  const startNext = () => {
    if (active >= max) return;
    const start = queue.shift();
    if (!start) return;
    active += 1;
    start();
  };

  return function run<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        // .then(task) turns a synchronous throw into a rejection.
        Promise.resolve()
          .then(task)
          .then(resolve, reject)
          // The slot is freed whether the task succeeded or failed.
          .finally(() => {
            active -= 1;
            startNext();
          });
      });
      startNext();
    });
  };
}

export function runWithLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const run = createLimiter(limit);
  return Promise.all(tasks.map((task) => run(task)));
}

const upload = createLimiter(2);
const wait = (ms: number, value: number) => () =>
  new Promise<number>((r) => setTimeout(() => r(value), ms));

export default function App() {
  // Each click adds a task; at most two run at a time across all clicks.
  return <button onClick={() => upload(wait(500, Date.now())).then(console.log)}>업로드 추가</button>;
}
`;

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
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "25분 안에 요구사항을 통과시켜야 할 때. 'limit 명의 일꾼이 작업 목록을 나눠 가져간다'는 그림이 그대로 짧은 코드가 된다.",
      points: [
        "limit 개의 async 일꾼이 next 인덱스 하나를 공유한다. 일꾼은 자기 작업이 끝나는 즉시 다음 작업을 가져가므로 묶음 단위로 기다리지 않는다.",
        "next++ 는 await 없이 한 번에 읽고 올린다. JS 는 한 스레드라 그 사이에 다른 일꾼이 끼어들 수 없어 같은 작업을 두 번 가져가지 않는다.",
        "결과는 index 자리에 넣어 tasks 순서를 지킨다.",
        "async 함수 안이라 tasks[index]() 가 동기로 던져도 거부로 바뀌어 Promise.all 로 전달된다.",
        "하나가 실패하면 결과는 곧바로 거부되지만 다른 일꾼은 남은 작업을 계속 시작한다. 면접에서는 이 차이를 짚고 실무 옵션으로 넘어간다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'실패하면 남은 작업은요?'라는 질문이 나오거나, 실패 뒤 요청을 더 보내면 안 될 때(대량 업로드, 일괄 수정).",
      points: [
        "failed 플래그로 실패한 뒤에는 새 작업을 시작하지 않는다. 이미 실행 중인 작업은 Promise 로 멈출 수 없어 그대로 끝난다.",
        "async 함수가 아니므로 Promise.resolve().then(() => tasks[index]()) 로 감싸, 작업이 동기로 던져도 거부로 바꾼다.",
        "Promise.all 없이 끝난 개수를 직접 센다. 결과 Promise 를 언제 확정하는지 코드에 그대로 보인다.",
        "limit 이 0 이하면 1 로 올린다. 0 이면 아무 작업도 시작하지 않아 영원히 대기한다.",
      ],
      code: practical,
    },
    {
      label: "큐 방식",
      when: "작업이 배열로 한꺼번에 오지 않고 클릭이나 파일 추가처럼 시간에 따라 들어올 때. p-limit 과 같은 모양이다.",
      points: [
        "createLimiter(limit) 가 돌려준 함수에 작업을 하나씩 넘긴다. 자리가 있으면 바로 시작하고, 없으면 큐에서 기다린다.",
        "작업이 끝나면 성공이든 실패든 finally 에서 자리를 돌려주고 큐의 다음 작업을 시작한다.",
        "runWithLimit 은 이 리미터 위에 Promise.all 한 줄로 만든다. 리미터 하나를 여러 곳에서 공유하면 앱 전체의 동시 요청 수를 묶을 수 있다.",
        "지금 과한 이유: 요구사항은 배열 하나를 한 번에 처리하는 것이라 큐와 리미터 객체가 늘린 코드만큼 얻는 게 없다.",
        "+ 로 바뀌는 조건: 업로드 화면처럼 실행 중에도 작업이 계속 들어오거나, 여러 화면이 하나의 동시 실행 한도를 함께 써야 할 때.",
      ],
      code: queued,
    },
  ],
  followUps: [
    {
      question: "배열을 limit 개씩 잘라 Promise.all 을 차례로 돌리면 안 되나요?",
      answer:
        "동작은 하지만 느리다. 묶음 안에서 가장 느린 작업이 끝날 때까지 나머지 자리가 놀아서, 묶음마다 가장 느린 작업의 시간이 더해진다. 풀 방식은 자리가 비는 즉시 채우므로 같은 limit 에서 전체 시간이 같거나 짧다. 요구사항의 '묶음 전체가 끝나기를 기다리지 않는다'가 바로 이 차이를 묻는 것이다.",
    },
    {
      question: "브라우저에서 동시 요청 수를 왜 제한하나요?",
      answer:
        "HTTP/1.1 에서는 브라우저가 호스트마다 동시 연결을 6개 정도로 제한해서 나머지는 어차피 대기한다. HTTP/2 는 연결 하나에 여러 요청을 보내지만, 수백 개를 한 번에 보내면 서버의 요청 제한(429)에 걸리거나 메모리와 대역폭을 한꺼번에 쓴다. 대량 업로드, 여러 페이지 일괄 조회처럼 요청이 많은 화면에서 limit 을 둔다.",
    },
    {
      question: "실패해도 나머지는 계속하고 결과를 모두 받으려면?",
      answer:
        "작업을 감싸서 거부되지 않게 만든다. () => task().then((value) => ({ status: \"fulfilled\", value }), (reason) => ({ status: \"rejected\", reason })) 로 바꿔 넣으면 allSettled 와 같은 모양의 결과 배열을 받는다. 그다음 실패한 것만 골라 retry 와 묶을 수 있다.",
    },
    {
      question: "실패한 뒤 이미 실행 중인 작업도 멈출 수 있나요?",
      answer:
        "Promise 만으로는 못 멈춘다. 작업 함수가 AbortSignal 을 받게 하고, 풀이 AbortController 하나를 만들어 모든 작업에 signal 을 넘긴 뒤 실패할 때 abort() 를 부른다. fetch 처럼 signal 을 지원하는 작업만 실제로 중단된다.",
    },
    {
      question: "결과 순서는 어떻게 지키나요? 복잡도는요?",
      answer:
        "작업을 시작할 때 index 를 정해 두고 결과를 그 자리에 넣는다. 끝난 순서대로 push 하면 순서가 섞인다. 각 작업을 한 번씩 시작하고 마치므로 관리 비용은 O(n) 이고, 전체 시간은 작업 시간과 limit 에 달려 있다. 큐 방식의 queue.shift() 는 최악 O(큐 길이) 지만, 대기 작업이 아주 많지 않으면 문제되지 않는다.",
    },
  ],
};
