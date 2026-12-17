import type { Problem } from "../types";

const basic = `export function flatten(arr: unknown[], depth = 1): unknown[] {
  const out: unknown[] = [];
  for (const item of arr) {
    // Infinity - 1 is still Infinity, so Infinity flattens all the way.
    if (Array.isArray(item) && depth > 0) out.push(...flatten(item, depth - 1));
    else out.push(item);
  }
  return out;
}

export default function App() {
  return <p>{JSON.stringify(flatten([1, [2, [3, [4]]]], 2))}</p>;
}
`;

const practical = `export function flatten(arr: unknown[], depth = 1): unknown[] {
  const out: unknown[] = [];
  // An explicit stack instead of recursion: very deep nesting cannot overflow the
  // call stack, and nothing is spread into push, which has an argument limit.
  // Each frame remembers where it stopped, like a call frame would.
  const stack = [{ items: arr, index: 0, depth }];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.index >= frame.items.length) {
      stack.pop();
      continue;
    }
    const i = frame.index++;
    // Like flat(), holes in a sparse array are skipped.
    if (!(i in frame.items)) continue;
    const item = frame.items[i];
    if (Array.isArray(item) && frame.depth > 0) stack.push({ items: item, index: 0, depth: frame.depth - 1 });
    else out.push(item);
  }
  return out;
}

export default function App() {
  return <p>{JSON.stringify(flatten([1, [2, [3, [4]]]], 2))}</p>;
}
`;

export const jsFlatten: Problem = {
  id: "js-flatten",
  title: "배열 평탄화 flatten",
  category: "JavaScript 구현",
  minutes: 10,
  summary: "Array.prototype.flat 을 쓰지 않고 중첩 배열을 depth 만큼 펼친다.",
  requirements: [
    "flatten(arr, depth) 를 export 한다. depth 를 생략하면 1 이다.",
    "depth 단계까지만 펼친다. depth 가 0 이면 얕은 복사본을 돌려준다.",
    "depth 가 Infinity 면 끝까지 펼친다.",
    "원본 배열은 바꾸지 않는다.",
    "Array.prototype.flat 과 flatMap 은 쓰지 않는다.",
  ],
  reference: { label: "MDN: Array.prototype.flat()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/flat" },
  starter: `export function flatten(arr: any[], depth = 1): any[] {
  return arr;
}

export default function App() {
  return <p>{JSON.stringify(flatten([1, [2, [3, [4]]]], 2))}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { flatten } from "./App";

// flat / flatMap 을 쓰면 실패하도록 잠시 막는다.
function noFlat(run: () => void) {
  const proto = Array.prototype as any;
  const flat = proto.flat;
  const flatMap = proto.flatMap;
  proto.flat = () => { throw new Error("flat 은 쓰지 않는다"); };
  proto.flatMap = () => { throw new Error("flatMap 은 쓰지 않는다"); };
  try {
    run();
  } finally {
    proto.flat = flat;
    proto.flatMap = flatMap;
  }
}

test("depth 를 생략하면 한 단계만 펼친다", () => {
  noFlat(() => expect(flatten([1, [2, [3]], 4])).toEqual([1, 2, [3], 4]));
});

test("depth 만큼 펼친다", () => {
  noFlat(() => expect(flatten([1, [2, [3, [4]]]], 2)).toEqual([1, 2, 3, [4]]));
});

test("Infinity 면 끝까지 펼친다", () => {
  noFlat(() => expect(flatten([[[[1]]], [2, [3, [4, [5]]]]], Infinity)).toEqual([1, 2, 3, 4, 5]));
});

test("depth 0 이면 펼치지 않은 새 배열을 돌려준다", () => {
  noFlat(() => {
    const arr = [1, [2]];
    const result = flatten(arr, 0);
    expect(result).toEqual([1, [2]]);
    expect(result === arr).toBe(false);
  });
});

test("원본 배열을 바꾸지 않는다", () => {
  noFlat(() => {
    const arr = [1, [2, [3]]];
    flatten(arr, Infinity);
    expect(arr).toEqual([1, [2, [3]]]);
  });
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "10분 안에 depth 요구사항을 통과시켜야 할 때. depth 를 다루기에는 재귀가 가장 짧다.",
      points: [
        "원소가 배열이고 depth 가 남았으면 depth - 1 로 재귀하고, 아니면 그대로 넣는다. Infinity - 1 은 Infinity 라서 끝까지 펼친다.",
        "depth 가 0 이면 아무것도 펼치지 않은 새 배열이 나온다. 원본은 읽기만 해서 바뀌지 않는다.",
        "push(...flatten()) 은 결과를 인자로 펼친다. 하위 배열이 아주 크면 인자 개수 한계로 RangeError 가 날 수 있다. 결과 배열을 재귀에 넘겨 직접 push 하면 피할 수 있다고 말한다.",
        "for...of 는 빈 칸(hole)을 undefined 로 읽는다. flat() 은 빈 칸을 건너뛰므로 이 부분은 다르다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'재귀 말고 반복문으로 바꿔 보세요', '아주 깊은 배열이면요?'라는 질문이 나올 때.",
      points: [
        "재귀 대신 스택 배열을 직접 관리한다. 각 칸은 배열, 다음에 볼 인덱스, 남은 depth 를 기억한다. 호출 스택이 하던 일을 그대로 옮긴 것이다.",
        "중첩이 수만 단계여도 호출 스택이 넘치지 않고, 스프레드 없이 하나씩 push 해서 인자 개수 한계도 없다.",
        "원소를 앞에서부터 순서대로 꺼내므로 결과를 뒤집을 필요가 없다.",
        "i in items 로 빈 칸을 건너뛰어 flat() 과 같은 결과를 낸다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "시간·공간 복잡도는?",
      answer:
        "펼쳐지는 모든 원소와 배열을 한 번씩 보므로 전체 원소 수 n 에 대해 O(n) 이다. 공간은 결과 배열 O(n) 에 더해 재귀 깊이(반복 방식은 스택 크기)만큼, 즉 실제로 펼치는 깊이 d 에 대해 O(d) 가 든다.",
    },
    {
      question: "스택으로 펼치는 다른 흔한 방법은요?",
      answer:
        "원소마다 [값, 남은 depth] 쌍을 스택에 넣고 pop 하면서 배열이면 그 원소들을 다시 넣고, 아니면 결과에 넣은 뒤 마지막에 reverse 하는 방법이다. pop 이 뒤에서부터 꺼내서 뒤집기가 필요하고, 원소마다 쌍을 만들어 메모리를 더 쓴다. 프레임에 인덱스를 두는 방식은 배열 하나에 칸 하나로 끝난다.",
    },
    {
      question: "원본을 바꾸지 않는다면 깊은 복사인가요?",
      answer:
        "아니다. 원본 배열은 읽기만 하고 결과는 새 배열에 담지만, 원소가 객체면 같은 객체를 가리키는 얕은 복사다. 결과 안의 객체를 고치면 원본 안의 객체도 바뀐다. flat() 도 같다.",
    },
    {
      question: "depth 에 음수, NaN, 소수가 오면요?",
      answer:
        "depth > 0 비교만 하므로 음수와 NaN 은 '펼치지 않음'이 되어 얕은 복사본이 나온다. flat() 도 둘을 0 으로 다룬다. 소수는 다르다. flat() 은 1.5 를 1 로 자르지만 이 구현은 1.5 → 0.5 로 한 단계 더 펼친다. 맞추려면 처음에 Math.floor 로 다듬는다.",
    },
    {
      question: "flat() 이 있는데 실무에서도 직접 구현하나요?",
      answer:
        "아니다. arr.flat(depth) 는 ES2019 부터 주요 브라우저와 Node 11 이상에 있다. 이 문제는 재귀와 종료 조건(depth)을 정확히 쓰는지, 재귀를 반복으로 옮길 수 있는지를 본다. 문자열 같은 배열이 아닌 이터러블은 펼치지 않는다는 점도 flat() 과 같다.",
    },
  ],
};
