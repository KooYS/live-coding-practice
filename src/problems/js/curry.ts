import type { Problem } from "../types";

const basic = `type AnyFunction = (...args: never[]) => unknown;
// Whether a call returns the result or another function depends on how many
// arguments arrive at run time, so the return type cannot be written statically.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Curried = (...args: unknown[]) => any;

export function curry(fn: AnyFunction): Curried {
  const call = fn as (...args: unknown[]) => unknown;
  // Every call builds a new array (args, ...more), so a partial can be reused safely.
  const curried: Curried = (...args) =>
    args.length >= fn.length ? call(...args) : (...more: unknown[]) => curried(...args, ...more);
  return curried;
}

const add = curry((a: number, b: number, c: number) => a + b + c);

export default function App() {
  return <p>{String(add(1)(2)(3))}</p>;
}
`;

const practical = `type AnyFunction = (...args: never[]) => unknown;
// Whether a call returns the result or another function depends on how many
// arguments arrive at run time, so the return type cannot be written statically.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Curried = (this: unknown, ...args: unknown[]) => any;

// fn.length stops counting at the first default or rest parameter,
// so callers can pass the arity explicitly, as lodash's curry(fn, arity) does.
export function curry(fn: AnyFunction, arity = fn.length): Curried {
  const call = fn as (this: unknown, ...args: unknown[]) => unknown;

  // Regular functions, not arrows, so a curried method still gets its this.
  const curried: Curried = function (this: unknown, ...args: unknown[]) {
    if (args.length >= arity) return call.apply(this, args);
    return function (this: unknown, ...more: unknown[]) {
      return curried.apply(this, [...args, ...more]);
    };
  };
  return curried;
}

const add = curry((a: number, b: number, c: number) => a + b + c);
const greet = curry((greeting: string, name = "손님") => greeting + ", " + name, 2);

export default function App() {
  return (
    <p>
      {String(add(1)(2)(3))} / {greet("안녕")("민수")}
    </p>
  );
}
`;

export const jsCurry: Problem = {
  id: "js-curry",
  title: "커링 curry",
  category: "JavaScript 구현",
  minutes: 15,
  summary: "인자를 나눠서 받을 수 있는 커리 함수를 만든다.",
  requirements: [
    "curry(fn) 을 export 한다. 필요한 인자 수는 fn.length 로 정한다.",
    "인자가 다 모이면 fn 을 호출해 결과를 돌려준다. 모자라면 나머지를 받는 함수를 돌려준다.",
    "한 번에 여러 개를 넘겨도 된다. add(1)(2)(3), add(1, 2)(3), add(1)(2, 3), add(1, 2, 3) 모두 같다.",
    "중간 함수를 여러 번 재사용해도 서로 영향을 주지 않는다.",
  ],
  reference: { label: "javascript.info: 커링", url: "https://ko.javascript.info/currying-partials" },
  starter: `export function curry(fn: (...args: any[]) => any): any {
  return fn;
}

const add = curry((a: number, b: number, c: number) => a + b + c);

export default function App() {
  return <p>{String(add(1)(2)(3))}</p>;
}
`,
  tests: `import { test, expect, fn } from "./lcp";
import { curry } from "./App";

const sum3 = (a: number, b: number, c: number) => a + b + c;

test("하나씩 넘기면 마지막에 결과를 돌려준다", () => {
  expect(curry(sum3)(1)(2)(3)).toBe(6);
});

test("여러 개씩 나눠 넘겨도 된다", () => {
  const add = curry(sum3);
  expect(add(1, 2)(3)).toBe(6);
  expect(add(1)(2, 3)).toBe(6);
  expect(add(1, 2, 3)).toBe(6);
});

test("인자가 모자라면 함수를 돌려주고 fn 은 아직 호출하지 않는다", () => {
  const spy = fn();
  const mul = curry((a: number, b: number) => {
    spy(a, b);
    return a * b;
  });
  const partial = mul(3);
  expect(typeof partial).toBe("function");
  expect(spy).toHaveBeenCalledTimes(0);
  expect(partial(4)).toBe(12);
  expect(spy).toHaveBeenCalledWith(3, 4);
});

test("fn.length 로 필요한 인자 수를 정한다", () => {
  const join = curry((a: string, b: string, c: string, d: string) => a + b + c + d);
  expect(join("a")("b")("c")("d")).toBe("abcd");
});

test("중간 함수를 재사용해도 서로 영향을 주지 않는다", () => {
  const add = curry(sum3);
  const add1 = add(1);
  expect(add1(2)(3)).toBe(6);
  expect(add1(10)(20)).toBe(31);
  const add1and2 = add1(2);
  expect(add1and2(100)).toBe(103);
  expect(add1and2(0)).toBe(3);
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "15분 안에 요구사항을 통과시켜야 할 때. '모자라면 모아 두고, 다 모이면 호출'만 담았다.",
      points: [
        "인자가 fn.length 이상이면 호출하고, 모자라면 지금까지 받은 인자를 클로저에 담은 함수를 돌려준다.",
        "(...args, ...more) 로 매번 새 배열을 만든다. 배열 하나에 push 하면 중간 함수를 다시 쓸 때 앞 호출의 인자가 남는다.",
        "반환값은 호출 방식에 따라 결과이거나 함수라서 정적으로 타입을 쓸 수 없다. any 는 Curried 타입 하나에만 두고 이유를 주석으로 남겼다.",
        "화살표 함수라 this 를 넘기지 않고, 기본값이나 나머지 매개변수가 있는 함수는 fn.length 가 작게 나와 일찍 호출된다. 면접에서는 이 두 가지를 한계로 먼저 말한다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'fn.length 가 틀리는 경우는?', '메서드에 쓰면요?' 같은 질문이 나올 때. lodash 의 curry(fn, arity) 와 같은 모양이다.",
      points: [
        "arity 를 두 번째 인자로 받는다. 기본값이 fn.length 라 요구사항은 그대로이고, 기본값·나머지 매개변수가 있는 함수는 호출하는 쪽이 개수를 정한다.",
        "curried 와 중간 함수를 일반 function 으로 만들고 apply 로 this 를 넘긴다. 객체 메서드를 커링해도 this 가 그 객체를 가리킨다.",
        "인자가 arity 보다 많이 오면 자르지 않고 모두 fn 에 넘긴다.",
        "lodash 의 자리 표시자(_)로 중간 인자를 비워 두는 기능은 넣지 않았다. 쓰임이 드물고 코드가 길어진다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "fn.length 는 언제 기대와 다르게 나오나요?",
      answer:
        "fn.length 는 첫 번째 기본값 매개변수나 나머지 매개변수 앞까지만 센다. (a, b = 1, c) => {} 는 1, (...args) => {} 는 0, (a, ...rest) => {} 는 1 이다. 이런 함수를 기본 구현으로 커링하면 인자가 다 모이기 전에 호출되고, length 가 0 이면 첫 호출에 곧바로 실행된다. 그래서 실무 옵션은 arity 를 직접 받는다.",
    },
    {
      question: "중간 함수를 재사용해도 안전한 이유는?",
      answer:
        "중간 함수가 들고 있는 args 를 바꾸지 않기 때문이다. 다음 호출은 [...args, ...more] 로 새 배열을 만든다. args.push(...more) 처럼 공유 배열을 바꾸면 add1(2)(3) 을 한 뒤 add1(10) 이 앞 호출의 인자까지 받아 결과가 틀린다.",
    },
    {
      question: "커링과 부분 적용(partial application)의 차이는?",
      answer:
        "커링은 인자 여러 개를 받는 함수를 인자 하나씩 받는 함수의 연쇄로 바꾸는 변환이다. 부분 적용은 인자 일부를 미리 고정한 새 함수를 만드는 것으로, fn.bind(null, 1) 이 그 예다. 이 문제의 curry 는 한 번에 여러 개도 받으므로 엄밀한 커링보다는 '자동 부분 적용'에 가깝고, lodash 의 curry 도 같은 방식이다.",
    },
    {
      question: "실무에서 커링은 어디에 쓰나요?",
      answer:
        "설정을 먼저 고정하고 데이터를 나중에 넘기는 함수를 만들 때 쓴다. 예를 들어 curry((field, a, b) => ...) 로 필드별 정렬 비교 함수를 만들어 list.sort(byField(\"name\")) 처럼 쓴다. React 핸들러에 id 를 먼저 묶는 용도로도 쓸 수 있지만, () => select(id) 화살표 함수가 더 읽기 쉬워서 그 때문에 커링을 들이는 경우는 드물다.",
    },
    {
      question: "TypeScript 로 정확한 타입을 줄 수 있나요?",
      answer:
        "가능하지만 길어진다. 매개변수 튜플에서 넘긴 인자 개수만큼 앞을 잘라 내고 남은 튜플로 다시 Curried 타입을 만드는 재귀 조건부 타입이 필요하다. 면접 시간 안에는 반환을 any 로 두되 범위를 타입 하나로 좁히고 이유를 말하는 편이 현실적이다. 라이브러리 수준의 타입이 필요하면 Ramda 의 타입 정의가 참고가 된다.",
    },
  ],
};
