import type { Problem } from "../types";

export const transferList: Problem = {
  id: "transfer-list",
  title: "트랜스퍼 리스트",
  category: "상태와 리스트",
  minutes: 20,
  summary: "체크한 항목을 왼쪽 목록과 오른쪽 목록 사이로 옮기는 트랜스퍼 리스트를 만든다.",
  requirements: [
    '목록 두 개는 aria-label 이 "왼쪽", "오른쪽" 인 <section> 이다. 처음에는 왼쪽에 ITEMS 전부, 오른쪽은 비어 있다.',
    "항목마다 <label> 로 이름이 붙은 체크박스를 보여 준다.",
    '"오른쪽으로 이동" 버튼은 왼쪽에서 체크한 항목을, "왼쪽으로 이동" 버튼은 오른쪽에서 체크한 항목을 반대편 목록 끝에 옮긴다. 옮긴 항목들은 원래 순서를 지킨다.',
    "옮겨진 항목은 체크가 풀린 상태다.",
    "옮길 항목이 하나도 체크되지 않았으면 그 방향 버튼은 disabled 다.",
  ],
  starter: `const ITEMS = ["HTML", "CSS", "JavaScript", "React"];

export default function App() {
  return (
    <div style={{ display: "flex", gap: 16 }}>
      <section aria-label="왼쪽">
        <ul>
          {ITEMS.map((item) => (
            <li key={item}>
              <label>
                <input type="checkbox" /> {item}
              </label>
            </li>
          ))}
        </ul>
      </section>
      <div>
        <button>오른쪽으로 이동</button>
        <button>왼쪽으로 이동</button>
      </div>
      <section aria-label="오른쪽">
        <ul></ul>
      </section>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const list = (name: string) =>
  within(screen.getByRole("region", { name }))
    .queryAllByRole("checkbox")
    .map((box) => (box.closest("label")!.textContent || "").trim());
const box = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const toRight = () => screen.getByRole("button", { name: "오른쪽으로 이동" }) as HTMLButtonElement;
const toLeft = () => screen.getByRole("button", { name: "왼쪽으로 이동" }) as HTMLButtonElement;

test("처음에는 왼쪽에 전부 있고 두 버튼 모두 disabled 다", () => {
  render(<App />);
  expect(list("왼쪽")).toEqual(["HTML", "CSS", "JavaScript", "React"]);
  expect(list("오른쪽")).toEqual([]);
  expect(toRight().disabled).toBe(true);
  expect(toLeft().disabled).toBe(true);
});

test("체크한 항목만 오른쪽으로 옮기고, 체크는 풀린다", () => {
  render(<App />);
  fireEvent.click(box("React"));
  fireEvent.click(box("CSS"));
  expect(toRight().disabled).toBe(false);
  fireEvent.click(toRight());
  expect(list("왼쪽")).toEqual(["HTML", "JavaScript"]);
  expect(list("오른쪽")).toEqual(["CSS", "React"]);
  expect(box("CSS").checked).toBe(false);
  expect(toRight().disabled).toBe(true);
});

test("왼쪽으로 옮기면 왼쪽 목록 끝에 붙는다", () => {
  render(<App />);
  fireEvent.click(box("HTML"));
  fireEvent.click(toRight());
  fireEvent.click(box("HTML"));
  expect(toLeft().disabled).toBe(false);
  fireEvent.click(toLeft());
  expect(list("왼쪽")).toEqual(["CSS", "JavaScript", "React", "HTML"]);
  expect(list("오른쪽")).toEqual([]);
});

test("한쪽 체크는 다른 방향 버튼에 영향을 주지 않는다", () => {
  render(<App />);
  fireEvent.click(box("HTML"));
  fireEvent.click(toRight());
  fireEvent.click(box("CSS"));
  expect(toLeft().disabled).toBe(true);
  fireEvent.click(toLeft());
  expect(list("오른쪽")).toEqual(["HTML"]);
});
`,
  solution: `import { useState } from "react";

const ITEMS = ["HTML", "CSS", "JavaScript", "React"];

function List({ name, items, checked, onToggle }: {
  name: string;
  items: string[];
  checked: string[];
  onToggle: (item: string) => void;
}) {
  return (
    <section aria-label={name}>
      <ul>
        {items.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={checked.includes(item)} onChange={() => onToggle(item)} /> {item}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  const [left, setLeft] = useState(ITEMS);
  const [right, setRight] = useState<string[]>([]);
  const [checked, setChecked] = useState<string[]>([]);

  const leftChecked = left.filter((item) => checked.includes(item));
  const rightChecked = right.filter((item) => checked.includes(item));

  function toggle(item: string) {
    setChecked(checked.includes(item) ? checked.filter((c) => c !== item) : [...checked, item]);
  }

  function moveRight() {
    setLeft(left.filter((item) => !leftChecked.includes(item)));
    setRight([...right, ...leftChecked]);
    setChecked(checked.filter((item) => !leftChecked.includes(item)));
  }

  function moveLeft() {
    setRight(right.filter((item) => !rightChecked.includes(item)));
    setLeft([...left, ...rightChecked]);
    setChecked(checked.filter((item) => !rightChecked.includes(item)));
  }

  return (
    <div style={{ display: "flex", gap: 16 }}>
      <List name="왼쪽" items={left} checked={checked} onToggle={toggle} />
      <div>
        <button disabled={leftChecked.length === 0} onClick={moveRight}>
          오른쪽으로 이동
        </button>
        <button disabled={rightChecked.length === 0} onClick={moveLeft}>
          왼쪽으로 이동
        </button>
      </div>
      <List name="오른쪽" items={right} checked={checked} onToggle={toggle} />
    </div>
  );
}
`,
};
