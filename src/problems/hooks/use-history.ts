import type { Problem } from "../types";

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
  solution: `import { useState } from "react";

type History<T> = { past: T[]; present: T; future: T[] };

export function useHistory<T>(initial: T) {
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
`,
};
