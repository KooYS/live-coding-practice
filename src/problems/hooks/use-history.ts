import type { Problem } from "../types";

const quick = `import { useState } from "react";

type History<T> = { past: T[]; present: T; future: T[] };

export function useHistory<T>(initial: T) {
  // 세 값을 한 state 에 둔다. undo 는 셋을 함께 바꿔야 해서, 따로 두면 서로 어긋날 수 있다.
  const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] });

  const set = (next: T) =>
    setHistory((h) => ({ past: [...h.past, h.present], present: next, future: [] }));

  const undo = () =>
    setHistory((h) =>
      h.past.length === 0
        ? h
        : { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] }
    );

  const redo = () =>
    setHistory((h) =>
      h.future.length === 0
        ? h
        : { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) }
    );

  return {
    value: history.present,
    set,
    undo,
    redo,
    // 따로 저장하지 않고 기록에서 계산한다.
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

export default function App() {
  const { value, set, undo, redo, canUndo, canRedo } = useHistory("");
  return (
    <div>
      <input value={value} onChange={(e) => set(e.target.value)} />
      <button onClick={undo} disabled={!canUndo}>실행 취소</button>
      <button onClick={redo} disabled={!canRedo}>다시 실행</button>
    </div>
  );
}
`;

const practical = `import { useCallback, useReducer } from "react";

type History<T> = { past: T[]; present: T; future: T[] };
type Action<T> = { type: "set"; next: T } | { type: "undo" } | { type: "redo" };

// 순수 함수라 컴포넌트 없이도 테스트할 수 있다.
function reducer<T>(h: History<T>, action: Action<T>): History<T> {
  switch (action.type) {
    case "set":
      // 같은 값이면 기록하지 않는다. 눌러도 아무것도 안 바뀌는 실행 취소 단계가 생기지 않는다.
      if (Object.is(action.next, h.present)) return h;
      return { past: [...h.past, h.present], present: action.next, future: [] };
    case "undo":
      if (h.past.length === 0) return h;
      return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
    case "redo":
      if (h.future.length === 0) return h;
      return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
  }
}

export function useHistory<T>(initial: T) {
  const [history, dispatch] = useReducer(
    (h: History<T>, action: Action<T>) => reducer(h, action),
    initial,
    (present): History<T> => ({ past: [], present, future: [] })
  );

  // dispatch 는 늘 같은 함수라 이 함수들도 렌더마다 바뀌지 않는다.
  // memo 한 자식이나 키보드 단축키 이펙트의 deps 에 넣어도 다시 실행되지 않는다.
  const set = useCallback((next: T) => dispatch({ type: "set", next }), []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  return {
    value: history.present,
    set,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

export default function App() {
  const { value, set, undo, redo, canUndo, canRedo } = useHistory("");
  return (
    <div>
      <input aria-label="메모" value={value} onChange={(e) => set(e.target.value)} />
      <button onClick={undo} disabled={!canUndo}>실행 취소</button>
      <button onClick={redo} disabled={!canRedo}>다시 실행</button>
    </div>
  );
}
`;

const scalable = `import { useCallback, useReducer } from "react";

type History<T> = { past: T[]; present: T; future: T[]; lastSetAt: number | null };

type Action<T> =
  | { type: "set"; next: T; at: number; limit: number; mergeWithin: number }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "reset"; present: T };

type Options = {
  /** 기록을 최대 몇 단계까지 남길지. 넘치면 가장 오래된 것부터 버린다. */
  limit?: number;
  /** 이 시간(ms) 안에 연달아 들어온 set 은 한 단계로 합친다. 0 이면 합치지 않는다. */
  mergeWithin?: number;
};

const fresh = <T,>(present: T): History<T> => ({ past: [], present, future: [], lastSetAt: null });

function reducer<T>(h: History<T>, action: Action<T>): History<T> {
  switch (action.type) {
    case "set": {
      if (Object.is(action.next, h.present)) return h;
      // 직전 set 에서 mergeWithin 안이면 present 만 바꾼다. 글자마다 단계가 생기지 않는다.
      const merge = h.lastSetAt !== null && action.at - h.lastSetAt < action.mergeWithin;
      const past = merge ? h.past : [...h.past, h.present].slice(-action.limit);
      return { past, present: action.next, future: [], lastSetAt: action.at };
    }
    case "undo":
      if (h.past.length === 0) return h;
      // 되돌린 뒤의 입력은 새 단계로 시작한다.
      return {
        past: h.past.slice(0, -1),
        present: h.past[h.past.length - 1],
        future: [h.present, ...h.future],
        lastSetAt: null,
      };
    case "redo":
      if (h.future.length === 0) return h;
      return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), lastSetAt: null };
    case "reset":
      return fresh(action.present);
  }
}

export function useHistory<T>(initial: T, { limit = 100, mergeWithin = 0 }: Options = {}) {
  const [history, dispatch] = useReducer(
    (h: History<T>, action: Action<T>) => reducer(h, action),
    initial,
    (present) => fresh(present)
  );

  // 시각은 reducer 밖(호출한 순간)에서 읽어 넘긴다. reducer 가 순수해야 StrictMode 에서 두 번 돌아도 같다.
  const set = useCallback(
    (next: T) => dispatch({ type: "set", next, at: Date.now(), limit, mergeWithin }),
    [limit, mergeWithin]
  );
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  // 저장하거나 새 문서를 열었을 때 기록을 비운다.
  const reset = useCallback((present: T) => dispatch({ type: "reset", present }), []);

  return {
    value: history.present,
    set,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

export default function App() {
  // 0.5초 안에 이어서 친 글자는 한 번에 되돌린다.
  const { value, set, undo, redo, canUndo, canRedo } = useHistory("", { mergeWithin: 500 });
  return (
    <div>
      <input aria-label="메모" value={value} onChange={(e) => set(e.target.value)} />
      <button onClick={undo} disabled={!canUndo}>실행 취소</button>
      <button onClick={redo} disabled={!canRedo}>다시 실행</button>
    </div>
  );
}
`;

export const useHistoryProblem: Problem = {
  id: "use-history",
  title: "useHistory 훅 (실행 취소 / 다시 실행)",
  category: "커스텀 훅",
  minutes: 20,
  summary: "값의 변경 기록을 남겨 실행 취소와 다시 실행을 할 수 있는 훅을 만든다.",
  requirements: [
    "useHistory(initial) 을 named export 한다. 반환값은 { value, set, undo, redo, canUndo, canRedo } 다.",
    "set(next) 는 value 를 바꾸고 이전 값을 기록에 남긴다.",
    "undo() 는 바로 전 값으로 돌아간다. 여러 번 부르면 계속 거슬러 올라간다. 더 돌아갈 값이 없으면 아무것도 하지 않는다.",
    "redo() 는 undo 로 되돌린 값을 다시 적용한다. 다시 적용할 값이 없으면 아무것도 하지 않는다.",
    "undo 한 뒤 set 으로 새 값을 넣으면 redo 기록은 지워진다.",
    "canUndo, canRedo 는 지금 undo / redo 가 가능한지를 boolean 으로 알려 준다.",
  ],
  starter: `import { useState } from "react";

export function useHistory<T>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  return {
    value,
    set: (next: T) => setValue(next),
    undo: () => {},
    redo: () => {},
    canUndo: false,
    canRedo: false,
  };
}

export default function App() {
  const { value, set, undo, redo, canUndo, canRedo } = useHistory("");
  return (
    <div>
      <input value={value} onChange={(e) => set(e.target.value)} />
      <button onClick={undo} disabled={!canUndo}>실행 취소</button>
      <button onClick={redo} disabled={!canRedo}>다시 실행</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import { useHistory } from "./App";

function Probe() {
  const { value, set, undo, redo, canUndo, canRedo } = useHistory(0);
  return (
    <div>
      <p data-testid="value">{value}</p>
      <p data-testid="flags">{String(canUndo) + "," + String(canRedo)}</p>
      <button onClick={() => set(value + 1)}>+1</button>
      <button onClick={() => set(value * 10)}>x10</button>
      <button onClick={undo}>undo</button>
      <button onClick={redo}>redo</button>
    </div>
  );
}

const value = () => screen.getByTestId("value").textContent;
const flags = () => screen.getByTestId("flags").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("처음에는 initial 이고 undo, redo 모두 불가능하다", () => {
  render(<Probe />);
  expect(value()).toBe("0");
  expect(flags()).toBe("false,false");
});

test("set 하면 undo 할 수 있고, undo 하면 전 값으로 돌아간다", () => {
  render(<Probe />);
  click("+1");
  expect(value()).toBe("1");
  expect(flags()).toBe("true,false");
  click("undo");
  expect(value()).toBe("0");
  expect(flags()).toBe("false,true");
});

test("undo 를 여러 번 하면 계속 거슬러 올라가고, 처음에서 멈춘다", () => {
  render(<Probe />);
  click("+1");
  click("+1");
  click("x10");
  expect(value()).toBe("20");
  click("undo");
  expect(value()).toBe("2");
  click("undo");
  click("undo");
  expect(value()).toBe("0");
  click("undo");
  expect(value()).toBe("0");
});

test("redo 는 되돌린 값을 순서대로 다시 적용한다", () => {
  render(<Probe />);
  click("+1");
  click("x10");
  click("undo");
  click("undo");
  click("redo");
  expect(value()).toBe("1");
  click("redo");
  expect(value()).toBe("10");
  expect(flags()).toBe("true,false");
  click("redo");
  expect(value()).toBe("10");
});

test("undo 뒤에 새 값을 넣으면 redo 기록이 지워진다", () => {
  render(<Probe />);
  click("+1");
  click("+1");
  click("undo");
  click("x10");
  expect(value()).toBe("10");
  expect(flags()).toBe("true,false");
  click("redo");
  expect(value()).toBe("10");
  click("undo");
  expect(value()).toBe("1");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 undo, redo, 기록 지우기를 모두 통과시켜야 할 때. past, present, future 세 칸 구조만 기억하면 바로 쓴다.",
      points: [
        "past, present, future 를 한 state 객체에 둔다. undo 하나가 셋을 함께 바꾸므로 한 번의 업데이트로 끝나야 어긋나지 않는다.",
        "모든 변경을 함수형 업데이트로 한다. 한 이벤트에서 undo 를 두 번 불러도 두 번째가 첫 번째 결과에서 계산된다.",
        "set 은 future 를 비운다. undo 뒤에 새 값을 넣으면 갈라진 미래는 버리는 것이 일반적인 편집기 동작이다.",
        "canUndo, canRedo 는 저장하지 않고 배열 길이로 계산한다.",
        "뺀 것: 같은 값 set 도 기록되고, 함수들이 렌더마다 새로 만들어진다. 면접에서는 '자식에 넘기거나 deps 에 넣을 거면 useReducer 로 바꿔 dispatch 를 쓴다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "undo, redo 를 툴바 버튼이나 키보드 단축키 이펙트에 넘겨야 해서 함수가 렌더마다 바뀌면 곤란할 때.",
      points: [
        "상태 전이를 reducer 한 곳에 모은다. 컴포넌트 없이 reducer 만 단위 테스트할 수 있다.",
        "set, undo, redo 는 dispatch 만 부르므로 useCallback 의 deps 가 비고, 렌더마다 같은 함수다. memo 한 자식이 다시 렌더되지 않고, 단축키 리스너도 다시 등록되지 않는다.",
        "지금 값과 같은 값을 set 하면 기록하지 않는다. 같은 값을 다시 고르는 클릭이 아무것도 안 바뀌는 실행 취소 단계를 만들지 않는다.",
        "입력창에 aria-label 을 준다. placeholder 도 label 도 없는 입력창은 스크린 리더에서 이름 없이 읽힌다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "텍스트 편집기, 그림판처럼 기록이 길어지고 글자마다 실행 취소 단계가 생기면 곤란할 때.",
      points: [
        "limit 로 기록 길이를 묶는다. 넘치면 가장 오래된 단계부터 버려서 오래 쓰는 화면에서도 메모리가 늘지 않는다.",
        "mergeWithin 안에 연달아 들어온 set 은 한 단계로 합친다. 타이핑 한 번을 실행 취소 한 번에 되돌린다. undo, redo 뒤의 입력은 새 단계로 시작한다.",
        "시각은 set 을 부른 순간 Date.now() 로 읽어 action 에 넣는다. reducer 안에서 읽으면 순수하지 않아서 StrictMode 의 이중 호출에서 결과가 달라질 수 있다.",
        "지금 과한 이유: 테스트와 요구사항은 단계 합치기도 길이 제한도 요구하지 않는다. 옵션 두 개가 reducer 의 모든 분기를 복잡하게 만든다.",
        "+ 로 바뀌는 조건: 실제 편집 화면이 생길 때. 상태가 크면 스냅샷 대신 변경분을 저장해야 해서 Immer 의 patches 나 zustand 의 zundo 같은 도구를 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "past, present, future 를 useState 세 개로 나누면 안 되나요?",
      answer:
        "undo 는 past 의 마지막을 present 로, present 를 future 앞으로 옮긴다. 세 state 로 나누면 각 업데이터가 다른 state 의 최신 값을 볼 수 없어서, 한 이벤트에서 undo 를 연달아 부르면 클로저의 옛 값으로 계산해 값이 사라지거나 겹친다. 함께 바뀌는 값은 한 state 나 reducer 로 묶어 한 번에 전이한다.",
    },
    {
      question: "value 가 바뀔 때 useEffect 에서 이전 값을 past 에 넣으면 더 간단하지 않나요?",
      answer:
        "더 복잡해진다. undo 로 value 가 바뀌어도 그 이펙트가 돌아서 되돌린 것 자체가 새 기록이 된다. 그걸 막으려면 '지금은 undo 중'이라는 플래그가 필요하다. 또 렌더가 한 번 끝난 뒤 기록하므로 렌더가 두 번 일어난다. 기록은 값이 바뀌는 원인인 set 안에서 남기는 것이 맞다.",
    },
    {
      question: "기록을 배열 하나와 현재 위치(index)로 관리하면 어떤가요?",
      answer:
        "같은 동작이다. set 은 index 뒤를 잘라내고 붙이며, undo, redo 는 index 만 움직인다. undo, redo 때 배열을 복사하지 않아도 되는 장점이 있다. past, present, future 는 present 를 바로 꺼내고 canUndo, canRedo 가 길이 비교 하나로 끝나서 읽기 쉽다. 면접에서는 읽기 쉬운 쪽을 고르고 다른 방식도 있다고 말하면 된다.",
    },
    {
      question: "상태가 아주 크면(도형 1만 개짜리 캔버스) 매번 통째로 저장해도 되나요?",
      answer:
        "불변 업데이트를 지켰다면 바뀐 부분만 새 객체이고 나머지는 이전 스냅샷과 공유되어 생각보다 싸다. 깊은 복사를 하면 단계마다 전체가 복사되어 금방 메모리가 찬다. 그래도 크면 길이 제한을 두고, 스냅샷 대신 변경분(Immer patches)이나 실행/되돌리기 쌍을 가진 커맨드 객체를 저장한다.",
    },
    {
      question: "set, undo 를 useCallback 으로 감싸야 하나요?",
      answer:
        "그냥 버튼 onClick 에 넘길 때는 필요 없다. 차이가 나는 건 memo 한 자식에 넘기거나, Ctrl+Z 단축키를 등록하는 이펙트의 deps 에 넣을 때다. 렌더마다 새 함수면 그때마다 리스너를 떼고 다시 단다. useReducer 를 쓰면 dispatch 가 늘 같은 함수라 deps 없이 고정된다. React Compiler 를 켜면 이런 메모는 컴파일러가 대신한다.",
    },
  ],
};
