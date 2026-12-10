import type { Problem } from "../types";

export const selectAll: Problem = {
  id: "select-all",
  title: "전체 선택 체크박스",
  category: "상태와 리스트",
  minutes: 15,
  summary: "전체 선택 체크박스와 개별 체크박스를 연동하고, 일부만 골랐을 때 indeterminate 를 보여 준다.",
  requirements: [
    'ITEMS 마다 <label> 로 이름이 붙은 체크박스를 보여 준다. 맨 위에는 "전체 선택" 체크박스가 있다.',
    '"전체 선택" 을 누르면 모두 체크되고, 모두 체크된 상태에서 누르면 모두 해제된다.',
    '일부만 체크되었을 때 "전체 선택" 을 누르면 모두 체크된다.',
    '"전체 선택" 은 모두 체크되었을 때만 checked 이고, 일부만 체크되었을 때 indeterminate 가 true 다. (indeterminate 는 HTML 속성이 아니라 DOM 프로퍼티라 ref 로 설정해야 한다.)',
    '<p> 에 "N개 선택됨" 을 보여 준다.',
  ],
  starter: `const ITEMS = ["사과", "바나나", "체리"];

export default function App() {
  return (
    <div>
      <label>
        <input type="checkbox" /> 전체 선택
      </label>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" /> {item}
            </label>
          </li>
        ))}
      </ul>
      <p>0개 선택됨</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const box = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const all = () => box("전체 선택");
const items = () => ["사과", "바나나", "체리"].map((name) => box(name).checked);

test("처음에는 아무것도 선택되지 않았다", () => {
  render(<App />);
  expect(items()).toEqual([false, false, false]);
  expect(all().checked).toBe(false);
  expect(all().indeterminate).toBe(false);
  expect(screen.getByText("0개 선택됨")).toBeTruthy();
});

test("전체 선택을 누르면 모두 체크되고, 다시 누르면 모두 해제된다", () => {
  render(<App />);
  fireEvent.click(all());
  expect(items()).toEqual([true, true, true]);
  expect(all().checked).toBe(true);
  expect(screen.getByText("3개 선택됨")).toBeTruthy();
  fireEvent.click(all());
  expect(items()).toEqual([false, false, false]);
  expect(all().checked).toBe(false);
});

test("일부만 체크하면 indeterminate 가 된다", () => {
  render(<App />);
  fireEvent.click(box("바나나"));
  expect(items()).toEqual([false, true, false]);
  expect(all().checked).toBe(false);
  expect(all().indeterminate).toBe(true);
  expect(screen.getByText("1개 선택됨")).toBeTruthy();
});

test("일부만 체크된 상태에서 전체 선택을 누르면 모두 체크된다", () => {
  render(<App />);
  fireEvent.click(box("사과"));
  fireEvent.click(all());
  expect(items()).toEqual([true, true, true]);
  expect(all().indeterminate).toBe(false);
});

test("하나씩 모두 체크하면 전체 선택도 체크된다", () => {
  render(<App />);
  fireEvent.click(box("사과"));
  fireEvent.click(box("바나나"));
  fireEvent.click(box("체리"));
  expect(all().checked).toBe(true);
  expect(all().indeterminate).toBe(false);
  fireEvent.click(box("체리"));
  expect(all().checked).toBe(false);
  expect(all().indeterminate).toBe(true);
});
`,
  solution: `import { useEffect, useRef, useState } from "react";

const ITEMS = ["사과", "바나나", "체리"];

export default function App() {
  const [checked, setChecked] = useState<string[]>([]);
  const allRef = useRef<HTMLInputElement>(null);
  const allChecked = checked.length === ITEMS.length;
  const some = checked.length > 0 && !allChecked;

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = some;
  }, [some]);

  function toggle(item: string) {
    setChecked(checked.includes(item) ? checked.filter((c) => c !== item) : [...checked, item]);
  }

  return (
    <div>
      <label>
        <input
          ref={allRef}
          type="checkbox"
          checked={allChecked}
          onChange={() => setChecked(allChecked ? [] : ITEMS)}
        />{" "}
        전체 선택
      </label>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /> {item}
            </label>
          </li>
        ))}
      </ul>
      <p>{checked.length}개 선택됨</p>
    </div>
  );
}
`,
};
