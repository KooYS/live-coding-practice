import type { Problem } from "../types";

export const jsPromiseAll: Problem = {
  id: "js-promise-all",
  title: "Promise.all 직접 구현",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "Promise.all 을 쓰지 않고 같은 동작을 하는 promiseAll 을 만든다.",
  requirements: [
    "promiseAll(values) 를 export 한다. Promise 를 돌려준다.",
    "모든 값이 이행되면 결과 배열로 이행한다. 결과 순서는 끝난 순서가 아니라 입력 순서다.",
    "Promise 가 아닌 값은 그대로 결과에 들어간다.",
    "하나라도 거부되면 곧바로 그 이유로 거부한다.",
    "빈 배열이면 곧바로 [] 로 이행한다.",
    "Promise.all, Promise.allSettled 는 쓰지 않는다.",
  ],
  reference: { label: "MDN: Promise.all()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Promise/all" },
  starter: `export function promiseAll<T>(values: (T | Promise<T>)[]): Promise<T[]> {
  return Promise.resolve([]);
}

const wait = (ms: number, value: string) => new Promise<string>((r) => setTimeout(() => r(value), ms));

export default function App() {
  promiseAll([wait(200, "느림"), wait(100, "빠름")]).then((r) => console.log(r));
  return <p>콘솔을 확인하세요</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { promiseAll } from "./App";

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

// 내장 함수를 쓰면 실패하도록 잠시 막는다.
async function noBuiltin(run: () => Promise<void>) {
  const P = Promise as any;
  const all = P.all;
  const allSettled = P.allSettled;
  P.all = () => { throw new Error("Promise.all 은 쓰지 않는다"); };
  P.allSettled = () => { throw new Error("Promise.allSettled 는 쓰지 않는다"); };
  try {
    await run();
  } finally {
    P.all = all;
    P.allSettled = allSettled;
  }
}

test("모두 이행되면 결과 배열로 이행한다", () =>
  noBuiltin(async () => {
    expect(await promiseAll([Promise.resolve(1), Promise.resolve(2)])).toEqual([1, 2]);
  }));

test("결과는 끝난 순서가 아니라 입력 순서다", () =>
  noBuiltin(async () => {
    const a = deferred<string>();
    const b = deferred<string>();
    const c = deferred<string>();
    const result = promiseAll([a.promise, b.promise, c.promise]);
    c.resolve("c");
    b.resolve("b");
    a.resolve("a");
    expect(await result).toEqual(["a", "b", "c"]);
  }));

test("모두 끝나기 전에는 이행하지 않는다", () =>
  noBuiltin(async () => {
    const a = deferred<number>();
    const b = deferred<number>();
    let done = false;
    promiseAll([a.promise, b.promise]).then(() => {
      done = true;
    });
    a.resolve(1);
    await flush();
    expect(done).toBe(false);
    b.resolve(2);
    await flush();
    expect(done).toBe(true);
  }));

test("Promise 가 아닌 값도 받는다", () =>
  noBuiltin(async () => {
    expect(await promiseAll([1, Promise.resolve(2), "three"])).toEqual([1, 2, "three"]);
  }));

test("하나라도 거부되면 곧바로 거부한다", () =>
  noBuiltin(async () => {
    const slow = deferred<number>();
    const result = promiseAll([slow.promise, Promise.reject(new Error("실패"))]).then(
      () => "이행됨",
      (error) => error.message
    );
    expect(await result).toBe("실패");
  }));

test("빈 배열이면 [] 로 이행한다", () =>
  noBuiltin(async () => {
    let value: unknown = null;
    promiseAll([]).then((r) => {
      value = r;
    });
    await flush();
    expect(value).toEqual([]);
  }));
`,
  solution: `export function promiseAll<T>(values: (T | Promise<T>)[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = new Array(values.length);
    let remaining = values.length;
    if (remaining === 0) resolve(results);
    values.forEach((value, index) => {
      Promise.resolve(value).then((result) => {
        results[index] = result;
        remaining -= 1;
        if (remaining === 0) resolve(results);
      }, reject);
    });
  });
}

const wait = (ms: number, value: string) => new Promise<string>((r) => setTimeout(() => r(value), ms));

export default function App() {
  promiseAll([wait(200, "느림"), wait(100, "빠름")]).then((r) => console.log(r));
  return <p>콘솔을 확인하세요</p>;
}
`,
};
