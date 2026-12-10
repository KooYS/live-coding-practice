import type { Problem } from "../types";

export const toast: Problem = {
  id: "toast",
  title: "토스트 알림",
  category: "이펙트와 비동기",
  minutes: 20,
  summary: "3초 뒤 저절로 사라지고, 최대 3개까지만 보이며, 직접 닫을 수도 있는 토스트를 만든다.",
  requirements: [
    '"알림 추가" 버튼을 누를 때마다 토스트가 하나 추가된다. 문구는 "알림 1", "알림 2" … 처럼 1부터 늘어나고 다시 쓰지 않는다.',
    "토스트는 각각 li 이고, 문구는 li 안의 span 에 넣는다. 새 토스트가 아래에 붙는다.",
    "각 토스트는 자기가 생긴 때로부터 3초 뒤에 사라진다. 다른 토스트를 추가하거나 닫아도 남은 시간이 바뀌지 않는다.",
    "한 번에 최대 3개만 보인다. 4번째가 추가되면 가장 오래된 것이 사라진다.",
    '각 토스트에는 "닫기" 버튼이 있고, 누르면 그 토스트만 바로 사라진다.',
  ],
  starter: `import { useState } from "react";

type Toast = { id: number; text: string };

export default function App() {
  const [toasts] = useState<Toast[]>([]);

  return (
    <div>
      <button>알림 추가</button>
      <ul>
        {toasts.map((toast) => (
          <li key={toast.id}>
            <span>{toast.text}</span>
            <button>닫기</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const add = () => fireEvent.click(screen.getByRole("button", { name: "알림 추가" }));
const wait = (ms: number) => act(() => advanceTimers(ms));
const texts = () =>
  screen.queryAllByRole("listitem").map((li) => (li.querySelector("span") as HTMLElement).textContent);
const close = (index: number) => fireEvent.click(screen.getAllByRole("button", { name: "닫기" })[index]);

test("알림 추가를 누르면 번호가 붙은 토스트가 생긴다", () => {
  useFakeTimers();
  render(<App />);
  add();
  add();
  expect(texts()).toEqual(["알림 1", "알림 2"]);
});

test("3초 뒤에 사라진다", () => {
  useFakeTimers();
  render(<App />);
  add();
  wait(2999);
  expect(texts()).toEqual(["알림 1"]);
  wait(1);
  expect(texts()).toEqual([]);
});

test("토스트마다 자기 시간에 사라진다", () => {
  useFakeTimers();
  render(<App />);
  add();
  wait(1000);
  add();
  wait(2000);
  expect(texts()).toEqual(["알림 2"]);
  wait(999);
  expect(texts()).toEqual(["알림 2"]);
  wait(1);
  expect(texts()).toEqual([]);
});

test("최대 3개까지만 보이고 오래된 것부터 밀려난다", () => {
  useFakeTimers();
  render(<App />);
  add();
  add();
  add();
  add();
  expect(texts()).toEqual(["알림 2", "알림 3", "알림 4"]);
});

test("닫기를 누르면 그 토스트만 사라진다", () => {
  useFakeTimers();
  render(<App />);
  add();
  add();
  add();
  close(1);
  expect(texts()).toEqual(["알림 1", "알림 3"]);
  add();
  expect(texts()).toEqual(["알림 1", "알림 3", "알림 4"]);
});

test("다른 토스트를 닫아도 남은 시간은 그대로다", () => {
  useFakeTimers();
  render(<App />);
  add();
  wait(2000);
  add();
  close(1);
  wait(1000);
  expect(texts()).toEqual([]);
});
`,
  solution: `import { useEffect, useRef, useState } from "react";

type Toast = { id: number; text: string };

// 토스트마다 자기 타이머를 가지므로 다른 토스트가 바뀌어도 시간이 다시 시작되지 않는다.
function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  useEffect(() => {
    const id = setTimeout(() => onClose(toast.id), 3000);
    return () => clearTimeout(id);
    // onClose 는 함수형 업데이트만 쓰므로 처음 것으로 충분하다.
  }, [toast.id]);

  return (
    <li>
      <span>{toast.text}</span>
      <button onClick={() => onClose(toast.id)}>닫기</button>
    </li>
  );
}

export default function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  function add() {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, text: "알림 " + id }].slice(-3));
  }

  function remove(id: number) {
    setToasts((list) => list.filter((t) => t.id !== id));
  }

  return (
    <div>
      <button onClick={add}>알림 추가</button>
      <ul>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={remove} />
        ))}
      </ul>
    </div>
  );
}
`,
};
