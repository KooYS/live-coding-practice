import type { Problem } from "../types";

const basic = `export function memoize<A extends unknown[], R>(fn: (...args: A) => R, resolver?: (...args: A) => unknown) {
  // Created per memoize call, so memoized functions never share a cache.
  const cache = new Map<unknown, R>();
  return (...args: A): R => {
    const key = resolver ? resolver(...args) : JSON.stringify(args);
    // has, not a truthy check on get: 0, false and undefined results are cached too.
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key) as R;
  };
}

const slowSquare = memoize((n: number) => n * n);

export default function App() {
  return <p>{slowSquare(12)}</p>;
}
`;

const practical = `type MemoizeOptions = {
  /** Upper bound on cached keys. The least recently used key goes first. */
  maxSize?: number;
};

export function memoize<A extends unknown[], R>(
  fn: (...args: A) => R,
  resolver?: (...args: A) => unknown,
  { maxSize = Infinity }: MemoizeOptions = {}
) {
  const cache = new Map<unknown, R>();

  const memoized = function (this: unknown, ...args: A): R {
    // Default key: JSON of all arguments. Fine for primitives and plain data;
    // pass a resolver for objects (e.g. user => user.id).
    const key = resolver ? resolver.apply(this, args) : JSON.stringify(args);
    if (cache.has(key)) {
      const hit = cache.get(key) as R;
      // Move to the end, so eviction below removes the least recently used key.
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }

    const result = fn.apply(this, args);
    cache.set(key, result);
    if (cache.size > maxSize) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
    // Callers at the same time share one promise, but a rejection is not kept:
    // the next call tries again. The identity check keeps a newer entry for the key.
    if (result instanceof Promise) {
      result.catch(() => {
        if (cache.get(key) === result) cache.delete(key);
      });
    }
    return result;
  };

  // Exposed like lodash's memoized.cache, so callers can clear or delete a key.
  memoized.cache = cache;
  return memoized;
}

const slowSquare = memoize((n: number) => n * n, undefined, { maxSize: 100 });

export default function App() {
  return <p>{slowSquare(12)}</p>;
}
`;

export const jsMemoize: Problem = {
  id: "js-memoize",
  title: "메모이제이션 memoize",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "같은 인자로 다시 부르면 저장해 둔 결과를 돌려주는 memoize 를 만든다.",
  requirements: [
    "memoize(fn, resolver) 를 export 한다. 반환값은 fn 과 같은 인자를 받는 함수다.",
    "캐시 key 는 resolver 가 있으면 resolver(...args) 의 결과, 없으면 JSON.stringify(args) 다.",
    "같은 key 로 다시 부르면 fn 을 호출하지 않고 저장해 둔 결과를 돌려준다.",
    "결과가 0, false, undefined 같은 거짓 값이어도 캐시한다.",
    "memoize 를 따로 부른 함수끼리는 캐시를 공유하지 않는다.",
  ],
  reference: { label: "lodash: _.memoize", url: "https://lodash.com/docs/#memoize" },
  starter: `export function memoize<A extends any[], R>(fn: (...args: A) => R, resolver?: (...args: A) => unknown) {
  return (...args: A): R => fn(...args);
}

const slowSquare = memoize((n: number) => n * n);

export default function App() {
  return <p>{slowSquare(12)}</p>;
}
`,
  tests: `import { test, expect, fn } from "./lcp";
import { memoize } from "./App";

test("같은 인자로 다시 부르면 fn 을 호출하지 않는다", () => {
  const square = fn((n: number) => n * n);
  const memo = memoize(square);
  expect(memo(4)).toBe(16);
  expect(memo(4)).toBe(16);
  expect(square).toHaveBeenCalledTimes(1);
});

test("다른 인자는 새로 계산한다", () => {
  const square = fn((n: number) => n * n);
  const memo = memoize(square);
  expect(memo(2)).toBe(4);
  expect(memo(3)).toBe(9);
  expect(square).toHaveBeenCalledTimes(2);
});

test("인자 여러 개를 key 로 쓴다", () => {
  const join = fn((...parts: unknown[]) => parts.join("|"));
  const memo = memoize(join);
  expect(memo(1, 2)).toBe("1|2");
  expect(memo("1,2")).toBe("1,2");
  expect(memo(1, 2)).toBe("1|2");
  expect(join).toHaveBeenCalledTimes(2);
});

test("거짓 결과도 캐시한다", () => {
  const zero = fn(() => 0);
  const nothing = fn(() => undefined);
  const memoZero = memoize(zero);
  const memoNothing = memoize(nothing);
  memoZero();
  memoZero();
  memoNothing();
  memoNothing();
  expect(zero).toHaveBeenCalledTimes(1);
  expect(nothing).toHaveBeenCalledTimes(1);
});

test("resolver 가 있으면 그 결과를 key 로 쓴다", () => {
  const getName = fn((user: { id: number; name: string }) => user.name);
  const memo = memoize(getName, (user) => user.id);
  expect(memo({ id: 1, name: "kim" })).toBe("kim");
  expect(memo({ id: 1, name: "lee" })).toBe("kim");
  expect(memo({ id: 2, name: "lee" })).toBe("lee");
  expect(getName).toHaveBeenCalledTimes(2);
});

test("memoize 한 함수끼리는 캐시를 공유하지 않는다", () => {
  const a = memoize((n: number) => n + 1);
  const b = memoize((n: number) => n * 10);
  expect(a(1)).toBe(2);
  expect(b(1)).toBe(10);
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "15분 안에 요구사항(key 규칙, 거짓 값 캐시, 캐시 분리)을 통과시켜야 할 때.",
      points: [
        "memoize 를 부를 때마다 새 Map 을 만들어 클로저에 둔다. memoize 한 함수끼리 캐시가 섞이지 않는다.",
        "key 는 resolver 가 있으면 그 결과, 없으면 JSON.stringify(args) 다. memo(1, 2) 는 '[1,2]', memo(\"1,2\") 는 '[\"1,2\"]' 라 서로 다르다. args.join(\",\") 이었다면 둘이 같은 key 가 된다.",
        "has 로 확인한다. get 결과의 참거짓으로 판단하면 0, false, undefined 결과를 매번 다시 계산한다.",
        "this 를 넘기지 않고, 캐시는 끝없이 커지고, 거부된 Promise 도 캐시에 남는다. 면접에서는 이 세 가지를 한계로 말한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "API 요청 함수를 memoize 하거나 오래 켜 두는 화면에서 쓸 때, 또는 '실패한 요청도 캐시되나요?'라는 질문이 나올 때.",
      points: [
        "결과가 Promise 면 거부될 때 캐시에서 지운다. 동시에 부른 쪽은 같은 Promise 를 나눠 쓰고, 실패한 뒤의 호출은 다시 요청한다.",
        "지울 때 캐시에 든 값이 그 Promise 인지 확인한다. 그사이 같은 key 에 새 값이 들어왔으면 건드리지 않는다.",
        "maxSize 를 넘으면 가장 오래 안 쓴 key 를 지운다. 적중할 때 delete 후 set 으로 순서를 갱신하는 LRU 방식이다.",
        "일반 function 과 apply 로 this 를 넘겨 메서드에도 쓸 수 있다. resolver 도 같은 this 로 부른다.",
        "cache 를 밖에 드러내 로그아웃처럼 비워야 할 때 memoized.cache.clear() 로 지운다. lodash 의 memoized.cache 와 같은 모양이다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "JSON.stringify 를 key 로 쓰면 어떤 문제가 있나요?",
      answer:
        "객체의 key 순서가 다르면 같은 내용도 다른 key 가 된다. 배열 안의 undefined 와 함수는 null 로 바뀌어 memo(undefined) 와 memo(null) 이 같은 key 다. Map 과 Set 은 {} 가 되어 내용이 달라도 같은 key 이고, 순환 참조는 에러를 던진다. 큰 객체는 호출마다 직렬화 비용도 든다. 인자가 원시값 몇 개일 때만 기본 key 를 쓰고, 객체는 resolver 로 id 를 key 로 삼는다.",
    },
    {
      question: "lodash 의 memoize 는 key 를 어떻게 정하나요?",
      answer:
        "resolver 가 없으면 첫 번째 인자만 key 로 쓴다. 그래서 인자가 여러 개인 함수를 그대로 memoize 하면 두 번째 인자가 달라도 처음 결과가 나온다. 캐시 구현은 memoize.Cache 에 Map 과 같은 인터페이스의 클래스를 넣어 바꿀 수 있다.",
    },
    {
      question: "React 의 useMemo, React.memo 와 무엇이 다른가요?",
      answer:
        "useMemo 는 컴포넌트 인스턴스 하나에서 직전 deps 와만 비교하는 '마지막 값 하나' 캐시다. 이 memoize 는 모든 key 의 결과를 들고 있어서 여러 인자 조합을 오가도 다시 계산하지 않는 대신 메모리가 쌓인다. React.memo 는 props 가 얕게 같으면 렌더를 건너뛰는 것이지 계산 결과 캐시가 아니다. 컴포넌트 밖의 순수 계산에는 memoize, 렌더 안의 파생 값에는 useMemo 를 쓴다.",
    },
    {
      question: "인자가 객체 하나면 WeakMap 으로 캐시하면 어떤가요?",
      answer:
        "객체를 참조로 key 삼는다면 WeakMap 이 맞다. 그 객체가 더 쓰이지 않으면 캐시 항목도 함께 수거되어 메모리가 새지 않는다. 대신 내용이 같아도 다른 객체면 다른 key 이고, 원시값은 key 가 될 수 없다. 상태 객체의 참조로 결과를 캐시하는 reselect 같은 셀렉터 라이브러리가 같은 생각이다.",
    },
    {
      question: "memoize 하면 안 되는 함수는?",
      answer:
        "결과가 인자만으로 정해지지 않는 함수다. 현재 시각, 난수, 바깥 변수를 읽는 함수는 처음 결과가 굳어 틀린 값을 돌려준다. 부수 효과(로그, 요청 전송)가 있는 함수는 두 번째 호출부터 효과가 사라진다. 결과가 변경 가능한 객체면 한 호출자가 고친 내용이 다음 호출자에게 보인다. 계산이 key 를 만드는 비용(JSON.stringify)보다 싸면 오히려 느려진다.",
    },
  ],
};
