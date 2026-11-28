import type { Problem } from "./types";

export const dynamicFields: Problem = {
  id: "dynamic-fields",
  title: "동적 입력 필드",
  category: "구조",
  minutes: 15,
  summary: "이메일 입력칸을 늘리고 줄일 수 있는 폼을 만든다.",
  requirements: [
    '처음에는 입력칸(placeholder "이메일")이 1개 있다.',
    '"추가" 버튼을 누르면 빈 입력칸이 맨 아래에 하나 늘어난다.',
    '입력칸마다 "삭제" 버튼이 있다. 입력칸이 1개뿐이면 그 삭제 버튼은 비활성화(disabled)된다.',
    "가운데 입력칸을 삭제해도 나머지 입력칸의 값은 그대로다.",
    'data-testid="output" 요소에, 비어 있지 않은 값들을 쉼표와 공백(", ")으로 이어서 보여 준다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <div>
        <input placeholder="이메일" />
        <button>삭제</button>
      </div>
      <button>추가</button>
      <p data-testid="output"></p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const inputs = () => screen.getAllByPlaceholderText("이메일") as HTMLInputElement[];
const values = () => inputs().map((input) => input.value);
const removes = () => screen.getAllByRole("button", { name: "삭제" }) as HTMLButtonElement[];
const add = () => fireEvent.click(screen.getByRole("button", { name: "추가" }));
const type = (index: number, value: string) =>
  fireEvent.change(inputs()[index], { target: { value } });
const output = () => screen.getByTestId("output").textContent;

test("처음에는 입력칸이 1개이고 삭제할 수 없다", () => {
  render(<App />);
  expect(inputs()).toHaveLength(1);
  expect(removes()[0].disabled).toBe(true);
});

test("추가하면 빈 입력칸이 늘어나고 삭제할 수 있게 된다", () => {
  render(<App />);
  type(0, "a@x.com");
  add();
  expect(values()).toEqual(["a@x.com", ""]);
  expect(removes()[0].disabled).toBe(false);
  expect(removes()[1].disabled).toBe(false);
});

test("입력칸마다 값을 따로 가진다", () => {
  render(<App />);
  add();
  type(0, "a@x.com");
  type(1, "b@x.com");
  expect(values()).toEqual(["a@x.com", "b@x.com"]);
});

test("가운데를 삭제해도 나머지 값은 그대로다", () => {
  render(<App />);
  add();
  add();
  type(0, "a@x.com");
  type(1, "b@x.com");
  type(2, "c@x.com");
  fireEvent.click(removes()[1]);
  expect(values()).toEqual(["a@x.com", "c@x.com"]);
});

test("1개만 남으면 다시 삭제할 수 없다", () => {
  render(<App />);
  add();
  fireEvent.click(removes()[0]);
  expect(inputs()).toHaveLength(1);
  expect(removes()[0].disabled).toBe(true);
});

test("비어 있지 않은 값만 이어서 보여 준다", () => {
  render(<App />);
  add();
  add();
  type(0, "a@x.com");
  type(2, "c@x.com");
  expect(output()).toBe("a@x.com, c@x.com");
});
`,
  solution: `import { useRef, useState } from "react";

type Field = { id: number; value: string };

export default function App() {
  const nextId = useRef(2);
  const [fields, setFields] = useState<Field[]>([{ id: 1, value: "" }]);

  const add = () => setFields((list) => [...list, { id: nextId.current++, value: "" }]);
  const remove = (id: number) => setFields((list) => list.filter((f) => f.id !== id));
  const change = (id: number, value: string) =>
    setFields((list) => list.map((f) => (f.id === id ? { ...f, value } : f)));

  return (
    <div>
      {fields.map((field) => (
        <div key={field.id}>
          <input
            placeholder="이메일"
            value={field.value}
            onChange={(e) => change(field.id, e.target.value)}
          />
          <button disabled={fields.length === 1} onClick={() => remove(field.id)}>
            삭제
          </button>
        </div>
      ))}
      <button onClick={add}>추가</button>
      <p data-testid="output">
        {fields
          .map((f) => f.value)
          .filter(Boolean)
          .join(", ")}
      </p>
    </div>
  );
}
`,
};
