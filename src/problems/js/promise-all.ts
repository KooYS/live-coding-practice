import type { Problem } from "../types";

const basic = `export function promiseAll<T>(values: (T | PromiseLike<T>)[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = new Array(values.length);
    let remaining = values.length;
    if (remaining === 0) resolve(results);
    values.forEach((value, index) => {
      // Promise.resolve wraps plain values and thenables alike.
      Promise.resolve(value).then((result) => {
        // By index, not push: results keep input order whatever order they finish in.
        results[index] = result;
        remaining -= 1;
        if (remaining === 0) resolve(results);
        // The first rejection settles the promise; later ones are ignored by Promise itself.
      }, reject);
    });
  });
}

const wait = (ms: number, value: string) => new Promise<string>((r) => setTimeout(() => r(value), ms));

export default function App() {
  promiseAll([wait(200, "느림"), wait(100, "빠름")]).then((r) => console.log(r));
  return <p>콘솔을 확인하세요</p>;
}
`;

const practical = `// Like the native one: accepts any iterable (Set, generator, ...), not only arrays.
export function promiseAll<T>(values: Iterable<T | PromiseLike<T>>): Promise<Awaited<T>[]> {
  return new Promise((resolve, reject) => {
    const results: Awaited<T>[] = [];
    // The length of an iterable is unknown until it is read to the end, so the
    // count starts at 1 for "still reading" and drops that 1 after the loop.
    let remaining = 1;
    let index = 0;
    // If the iterable throws, the executor throws and the promise rejects.
    for (const value of values) {
      const i = index++;
      remaining += 1;
      Promise.resolve(value).then((result) => {
        results[i] = result;
        remaining -= 1;
        if (remaining === 0) resolve(results);
      }, reject);
    }
    remaining -= 1;
    // Nothing pending (empty input): resolve now, like Promise.all([]).
    if (remaining === 0) resolve(results);
  });
}

const wait = (ms: number, value: string) => new Promise<string>((r) => setTimeout(() => r(value), ms));

export default function App() {
  promiseAll(new Set([wait(200, "느림"), wait(100, "빠름")])).then((r) => console.log(r));
  return <p>콘솔을 확인하세요</p>;
}
`;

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
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "15분 안에 요구사항(입력 순서, 일반 값, 첫 거부, 빈 배열)을 통과시켜야 할 때.",
      points: [
        "Promise.resolve 로 감싸 일반 값, Promise, thenable 을 같은 방식으로 다룬다.",
        "결과는 push 가 아니라 index 자리에 넣는다. 끝난 순서와 상관없이 입력 순서가 유지된다.",
        "남은 개수 remaining 을 센다. results 는 길이를 미리 정한 배열이라 results.length 로는 다 끝났는지 알 수 없다.",
        "거부는 reject 를 그대로 넘긴다. Promise 는 한 번만 확정되므로 두 번째 거부부터는 저절로 무시된다.",
        "빈 배열이면 forEach 가 돌지 않아서 따로 resolve 한다. 이 줄이 없으면 영원히 대기한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'Set 이나 제너레이터를 넘기면요?'라는 질문이 나올 때. 네이티브 Promise.all 처럼 이터러블을 받는다.",
      points: [
        "배열이 아닌 이터러블(Set, Map.values(), 제너레이터)도 받는다. for...of 로 한 번만 읽어서 제너레이터를 두 번 돌리지 않는다.",
        "이터러블은 끝까지 읽기 전에는 길이를 모른다. remaining 을 1 에서 시작해 읽는 동안 확정되지 않게 막고, 다 읽은 뒤 1 을 뺀다. 명세의 Promise.all 도 같은 방식으로 센다.",
        "이터러블이 읽는 도중 에러를 던지면 executor 가 던진 셈이 되어 결과 Promise 가 거부된다.",
        "반환 타입을 Awaited<T>[] 로 둬서 thenable 을 넣어도 풀린 값의 타입이 나온다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "Promise.all, allSettled, race, any 의 차이는?",
      answer:
        "all 은 모두 이행되면 결과 배열로 이행하고, 하나라도 거부되면 곧바로 거부한다. allSettled 는 거부되지 않고 모두 끝날 때까지 기다려 { status, value } 또는 { status, reason } 배열을 준다. race 는 가장 먼저 확정된 것(이행이든 거부든)을 따른다. any 는 가장 먼저 이행된 것을 따르고, 모두 거부되면 AggregateError 로 거부한다.",
    },
    {
      question: "하나가 거부되면 나머지 작업은 멈추나요?",
      answer:
        "멈추지 않는다. Promise 는 이미 시작된 작업의 결과를 가리킬 뿐이라 결과 Promise 가 거부돼도 나머지 요청은 끝까지 진행되고 결과만 버려진다. 실제로 멈추려면 요청마다 같은 AbortController 의 signal 을 넘기고, 거부될 때 abort() 를 부른다.",
    },
    {
      question: "React 에서 Promise.all 은 언제 쓰나요?",
      answer:
        "서로 의존하지 않는 요청을 동시에 보낼 때다. await a(); await b(); 로 쓰면 b 가 a 를 기다리는 워터폴이 되어 두 요청 시간이 더해진다. Promise.all([a(), b()]) 는 가장 느린 요청 시간만큼 걸린다. 하나가 실패해도 나머지를 보여 줘야 하는 대시보드라면 allSettled 를 쓴다.",
    },
    {
      question: "value.then 을 바로 부르지 않고 Promise.resolve(value) 로 감싸는 이유는?",
      answer:
        "일반 값에는 then 이 없다. 다른 라이브러리의 thenable 은 then 이 콜백을 동기로 부르거나 여러 번 부르는 식으로 규칙을 어길 수 있다. Promise.resolve 는 일반 값을 감싸고 thenable 은 진짜 Promise 로 바꿔서, 콜백이 항상 비동기로 한 번만 불리게 한다.",
    },
    {
      question: "빈 배열에서 resolve 를 동기로 부르면 then 콜백도 동기로 실행되나요?",
      answer:
        "아니다. resolve 는 동기로 불러도 then 콜백은 항상 마이크로태스크로 나중에 실행된다. 그래서 promiseAll([]).then(f) 다음 줄의 코드가 f 보다 먼저 실행된다. 이 규칙 덕분에 호출하는 쪽은 결과가 언제 오든 같은 순서를 기대할 수 있다.",
    },
  ],
};
