import type { Problem } from "../types";

const basic = `export function deepClone<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return new Date(value.getTime()) as T;
  // Already copied: reuse that copy, so a cycle in the original is a cycle in the copy.
  if (seen.has(value)) return seen.get(value) as T;

  const source = value as Record<string, unknown>;
  const copy = (Array.isArray(value) ? [] : {}) as Record<string, unknown>;
  // Registered before the children are copied, so a child pointing back finds it.
  seen.set(value, copy);
  for (const key of Object.keys(source)) {
    copy[key] = deepClone(source[key], seen);
  }
  return copy as T;
}

const original = { name: "kim", tags: ["a", "b"] };

export default function App() {
  const copy = deepClone(original);
  return <p>{copy === original ? "같은 객체" : "새 객체"}</p>;
}
`;

const practical = `export function deepClone<T>(value: T): T {
  // Inside the function, so callers cannot pass their own and every call starts fresh.
  const seen = new WeakMap<object, unknown>();

  // Registers the copy before its contents are filled in, for cycles and shared references.
  const remember = <C,>(original: object, copy: C): C => {
    seen.set(original, copy);
    return copy;
  };

  const clone = (input: unknown): unknown => {
    // Primitives and functions are shared as they are; a function cannot be copied.
    if (input === null || typeof input !== "object") return input;
    if (seen.has(input)) return seen.get(input);

    if (input instanceof Date) return remember(input, new Date(input.getTime()));
    if (input instanceof RegExp) {
      const copy = remember(input, new RegExp(input.source, input.flags));
      copy.lastIndex = input.lastIndex;
      return copy;
    }
    if (input instanceof Map) {
      const copy = remember(input, new Map<unknown, unknown>());
      // Keys stay as they are: an object key is found by identity, so a copied key
      // could no longer be looked up with the original object. lodash does the same.
      input.forEach((item, key) => copy.set(key, clone(item)));
      return copy;
    }
    if (input instanceof Set) {
      const copy = remember(input, new Set<unknown>());
      input.forEach((item) => copy.add(clone(item)));
      return copy;
    }

    // Same prototype, so a class instance keeps its methods and instanceof still holds.
    const copy = remember(
      input,
      (Array.isArray(input) ? new Array(input.length) : Object.create(Object.getPrototypeOf(input))) as Record<
        PropertyKey,
        unknown
      >
    );
    const source = input as Record<PropertyKey, unknown>;
    // Own enumerable keys, symbols included. An array's length is not enumerable,
    // and holes have no key, so a sparse array stays sparse.
    for (const key of Reflect.ownKeys(source)) {
      if (Object.prototype.propertyIsEnumerable.call(source, key)) copy[key] = clone(source[key]);
    }
    return copy;
  };

  return clone(value) as T;
}

class Point {
  constructor(public x: number, public y: number) {}
  length() {
    return Math.hypot(this.x, this.y);
  }
}

const original = { at: new Point(3, 4), tags: new Set(["a"]), byId: new Map([[1, { name: "kim" }]]) };

export default function App() {
  const copy = deepClone(original);
  return (
    <p>
      {copy.at.length()} / {copy.byId.get(1) === original.byId.get(1) ? "같은 객체" : "새 객체"}
    </p>
  );
}
`;

export const jsDeepClone: Problem = {
  id: "js-deep-clone",
  title: "깊은 복사 deepClone",
  category: "JavaScript 구현",
  minutes: 20,
  summary: "중첩된 객체, 배열, Date 를 깊게 복사하는 함수를 만든다.",
  requirements: [
    "deepClone(value) 를 export 한다.",
    "원시값은 그대로 돌려준다.",
    "객체와 배열은 안쪽까지 새로 만든다. 복사본을 바꿔도 원본은 바뀌지 않는다.",
    "Date 는 같은 시각을 가진 새 Date 로 복사한다.",
    "순환 참조가 있어도 멈추지 않고, 복사본 안에서 같은 구조로 이어진다.",
    "structuredClone 과 JSON.parse(JSON.stringify()) 는 쓰지 않는다.",
  ],
  reference: { label: "MDN: structuredClone()", url: "https://developer.mozilla.org/ko/docs/Web/API/Window/structuredClone" },
  starter: `export function deepClone<T>(value: T): T {
  return value;
}

const original = { name: "kim", tags: ["a", "b"] };

export default function App() {
  const copy = deepClone(original);
  return <p>{copy === original ? "같은 객체" : "새 객체"}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { deepClone } from "./App";

// structuredClone 을 쓰면 실패하도록 잠시 막는다.
function noBuiltin(run: () => void) {
  const g = globalThis as any;
  const original = g.structuredClone;
  g.structuredClone = () => { throw new Error("structuredClone 은 쓰지 않는다"); };
  try {
    run();
  } finally {
    g.structuredClone = original;
  }
}

test("원시값은 그대로 돌려준다", () => {
  noBuiltin(() => {
    expect(deepClone(1)).toBe(1);
    expect(deepClone("a")).toBe("a");
    expect(deepClone(null)).toBeNull();
    expect(deepClone(undefined)).toBe(undefined);
  });
});

test("중첩 객체와 배열을 새로 만든다", () => {
  noBuiltin(() => {
    const original = { a: 1, b: { c: [1, { d: 2 }] } };
    const copy = deepClone(original);
    expect(copy).toEqual(original);
    expect(copy === original).toBe(false);
    expect(copy.b === original.b).toBe(false);
    expect(copy.b.c === original.b.c).toBe(false);
    expect(copy.b.c[1] === original.b.c[1]).toBe(false);
  });
});

test("복사본을 바꿔도 원본은 그대로다", () => {
  noBuiltin(() => {
    const original = { list: [1, 2], nested: { x: 1 } };
    const copy = deepClone(original);
    copy.list.push(3);
    copy.nested.x = 99;
    expect(original).toEqual({ list: [1, 2], nested: { x: 1 } });
  });
});

test("배열은 배열로 복사한다", () => {
  noBuiltin(() => {
    const copy = deepClone([[1], [2]]);
    expect(Array.isArray(copy)).toBe(true);
    expect(Array.isArray(copy[0])).toBe(true);
    expect(copy).toEqual([[1], [2]]);
  });
});

test("Date 는 같은 시각의 새 Date 가 된다", () => {
  noBuiltin(() => {
    const date = new Date(2024, 0, 15);
    const copy = deepClone({ when: date });
    expect(copy.when instanceof Date).toBe(true);
    expect(copy.when === date).toBe(false);
    expect(copy.when.getTime()).toBe(date.getTime());
  });
});

test("순환 참조를 처리한다", () => {
  noBuiltin(() => {
    const original: any = { name: "root", child: { name: "child" } };
    original.child.parent = original;
    original.self = original;
    const copy = deepClone(original);
    expect(copy === original).toBe(false);
    expect(copy.self === copy).toBe(true);
    expect(copy.child.parent === copy).toBe(true);
    expect(copy.child === original.child).toBe(false);
  });
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "20분 안에 요구사항(객체, 배열, Date, 순환 참조)을 통과시켜야 할 때.",
      points: [
        "원시값은 그대로, Date 는 같은 시각으로 새로 만들고, 객체와 배열은 Object.keys 로 돌며 재귀로 복사한다.",
        "WeakMap 에 '원본 → 복사본'을 기록한다. 자식을 복사하기 전에 기록해야 자식이 부모를 가리킬 때 같은 복사본을 찾는다.",
        "같은 객체를 두 곳에서 가리키면 복사본에서도 한 객체를 가리킨다. 기록이 순환뿐 아니라 공유 참조도 지킨다.",
        "Map 과 Set 은 자기 key 가 없어 빈 객체가 되고, 클래스 인스턴스는 메서드를 잃는다. 요구사항 밖이라 뺐다고 말한다.",
        "seen 이 두 번째 매개변수로 밖에 드러난다. 짧게 쓰려는 선택이고, 실무 옵션은 안쪽 함수로 숨긴다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "'Map 이나 클래스 인스턴스를 넣으면요?'라는 질문이 나올 때, 또는 structuredClone 이 거부하는 값(함수가 섞인 객체, 클래스 인스턴스)을 복사해야 할 때.",
      points: [
        "Map, Set, RegExp 를 각각 같은 종류로 복사한다. Map 의 key 는 그대로 두고 값만 복사한다. 객체 key 는 참조로 찾기 때문이다.",
        "Object.create(원본의 프로토타입)으로 만들어 클래스 인스턴스가 메서드와 instanceof 를 유지한다.",
        "Reflect.ownKeys 로 심볼 key 까지 보되 열거 가능한 것만 복사한다. 배열의 length 는 열거되지 않아 빠지고, 빈 칸(hole)은 key 가 없어 그대로 비어 있다.",
        "함수는 복사할 방법이 없어 같은 함수를 공유한다. structuredClone 은 함수를 만나면 DataCloneError 를 던진다.",
        "getter 는 값을 읽어 일반 속성으로 복사한다. 속성 설명자와 private 필드(#x)는 복사하지 않아서, #x 를 쓰는 메서드는 복사본에서 TypeError 를 낸다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "JSON.parse(JSON.stringify(x)) 로 복사하면 무엇이 깨지나요?",
      answer:
        "Date 는 ISO 문자열이 된다. 값이 undefined, 함수, 심볼인 속성은 사라지고, 배열 안에 있으면 null 이 된다. NaN 과 Infinity 도 null 이 된다. Map, Set, RegExp 는 {} 가 되고 클래스 인스턴스는 프로토타입을 잃는다. 순환 참조와 BigInt 는 TypeError 를 던진다.",
    },
    {
      question: "structuredClone 을 쓰면 되지 않나요?",
      answer:
        "대부분은 그게 맞다. Date, RegExp, Map, Set, ArrayBuffer, 순환 참조를 모두 처리하고 브라우저와 Node 17 이상에 내장되어 있다. 다만 함수나 DOM 노드가 있으면 DataCloneError 를 던지고, 클래스 인스턴스는 프로토타입을 잃어 평범한 객체가 되며, getter 는 값으로 바뀐다. 이런 값을 다뤄야 할 때만 직접 만들거나 lodash 의 cloneDeep 을 쓴다.",
    },
    {
      question: "WeakMap 대신 Map 을 쓰면 안 되나요?",
      answer:
        "이 구현에서는 Map 도 된다. seen 을 호출마다 새로 만들고 호출이 끝나면 통째로 버리기 때문이다. WeakMap 을 고른 이유는 key 가 객체뿐이라는 의도가 드러나고, seen 을 혹시 오래 들고 있어도 원본 객체가 수거되는 걸 막지 않기 때문이다.",
    },
    {
      question: "아주 깊게 중첩된 객체는 어떻게 되나요?",
      answer:
        "재귀라서 중첩이 수천 단계를 넘으면 RangeError(Maximum call stack size exceeded)가 날 수 있다. 정확한 한계는 엔진과 스택 크기에 따라 다르다. 실제 데이터에서는 드물지만, 필요하면 [원본, 복사본] 쌍을 명시적인 스택에 넣고 while 로 도는 반복 방식으로 바꾼다.",
    },
    {
      question: "React 에서 상태를 바꿀 때 깊은 복사를 쓰나요?",
      answer:
        "보통 쓰지 않는다. 깊은 복사는 바뀌지 않은 하위 객체까지 새로 만들어서, React.memo 나 useMemo 처럼 참조로 비교하는 곳이 모두 '바뀌었다'고 판단해 불필요한 렌더가 생긴다. 바뀐 경로만 스프레드로 새로 만들고 나머지는 참조를 공유하는 게 맞다. 중첩이 깊어 손으로 하기 번거로우면 Immer 를 쓴다.",
    },
  ],
};
