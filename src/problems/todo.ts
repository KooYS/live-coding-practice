import type { Problem } from "./types";

export const todo: Problem = {
  id: "todo",
  title: "할 일 목록",
  category: "상태와 리스트",
  minutes: 20,
  summary: "추가, 완료 표시, 삭제가 되는 할 일 목록을 만든다.",
  requirements: [
    '입력창(placeholder "할 일")에 글을 쓰고 "추가" 버튼을 누르면 목록(li)에 추가되고 입력창이 비워진다.',
    "공백뿐인 입력은 추가하지 않는다.",
    "각 항목에는 체크박스가 있고, 체크하면 완료로 표시된다.",
    '각 항목에는 "삭제" 버튼이 있다.',
    'data-testid="left" 요소에 완료하지 않은 개수를 "남은 일 N개" 형식으로 표시한다.',
    "같은 글자의 항목이 여러 개 있어도 각각 따로 동작한다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <input placeholder="할 일" />
      <button>추가</button>
      <ul></ul>
      <p data-testid="left">남은 일 0개</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const input = () => screen.getByPlaceholderText("할 일") as HTMLInputElement;
const items = () => screen.queryAllByRole("listitem");
const left = () => screen.getByTestId("left").textContent;

function item(index: number) {
  const found = items()[index];
  if (!found) throw new Error("목록에 " + (index + 1) + "번째 항목(li)이 없다");
  return found;
}

function add(text: string) {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "추가" }));
}

test("추가하면 목록에 나타나고 입력창이 비워진다", () => {
  render(<App />);
  add("빨래");
  expect(items()).toHaveLength(1);
  expect(items()[0].textContent).toContain("빨래");
  expect(input().value).toBe("");
  expect(left()).toBe("남은 일 1개");
});

test("공백뿐인 입력은 추가하지 않는다", () => {
  render(<App />);
  add("   ");
  expect(items()).toHaveLength(0);
  expect(left()).toBe("남은 일 0개");
});

test("체크하면 남은 개수가 줄어든다", () => {
  render(<App />);
  add("빨래");
  add("청소");
  const box = within(item(0)).getByRole("checkbox") as HTMLInputElement;
  fireEvent.click(box);
  expect(box.checked).toBe(true);
  expect(left()).toBe("남은 일 1개");
  fireEvent.click(box);
  expect(left()).toBe("남은 일 2개");
});

test("삭제 버튼은 그 항목만 지운다", () => {
  render(<App />);
  add("빨래");
  add("청소");
  fireEvent.click(within(item(0)).getByRole("button", { name: "삭제" }));
  expect(items()).toHaveLength(1);
  expect(items()[0].textContent).toContain("청소");
});

test("같은 글자의 항목도 각각 따로 동작한다", () => {
  render(<App />);
  add("물 마시기");
  add("물 마시기");
  expect(items()).toHaveLength(2);
  fireEvent.click(within(item(1)).getByRole("checkbox"));
  expect(left()).toBe("남은 일 1개");
  fireEvent.click(within(item(0)).getByRole("button", { name: "삭제" }));
  expect(items()).toHaveLength(1);
  expect(left()).toBe("남은 일 0개");
});
`,
  solution: `import { useRef, useState } from "react";

type Todo = { id: number; text: string; done: boolean };

export default function App() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextId = useRef(1);

  function add() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((list) => [...list, { id: nextId.current++, text: trimmed, done: false }]);
    setText("");
  }

  const toggle = (id: number) =>
    setTodos((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id: number) => setTodos((list) => list.filter((t) => t.id !== id));

  return (
    <div>
      <input placeholder="할 일" value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={add}>추가</button>
      <ul>
        {todos.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
              <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.text}</span>
            </label>
            <button onClick={() => remove(t.id)}>삭제</button>
          </li>
        ))}
      </ul>
      <p data-testid="left">남은 일 {todos.filter((t) => !t.done).length}개</p>
    </div>
  );
}
`,
};
