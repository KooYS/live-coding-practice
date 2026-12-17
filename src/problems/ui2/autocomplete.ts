import type { Problem } from "../types";

export const autocomplete: Problem = {
  id: "autocomplete",
  title: "자동완성 (키보드 탐색)",
  category: "UI 컴포넌트",
  minutes: 25,
  summary: "입력에 맞춰 후보를 보여 주고, 방향키와 Enter, Esc 로 고르는 자동완성을 만든다.",
  requirements: [
    'input 은 role="combobox", aria-label="과일 검색" 이다. 입력값이 있으면 FRUITS 중 입력값을 포함하는 항목(대소문자 무시)을 role="listbox" 안의 role="option" 으로 보여 준다. 입력값이 비어 있으면 listbox 를 그리지 않는다.',
    'input 의 aria-expanded 는 listbox 가 보일 때 "true", 아니면 "false" 다. 일치하는 항목이 없으면 listbox 대신 "결과 없음" 을 보여 준다.',
    'ArrowDown 은 다음 항목, ArrowUp 은 이전 항목을 강조한다. 처음 ArrowDown 은 첫 항목, 처음 ArrowUp 은 마지막 항목이다. 끝에서 넘어가면 반대쪽 끝으로 돈다. 강조된 option 만 aria-selected="true", 나머지는 "false" 다.',
    "입력값이 바뀌면 강조가 사라진다.",
    "강조된 항목에서 Enter 를 누르거나 항목을 클릭하면 input 값이 그 항목이 되고 목록이 닫힌다. 강조된 항목이 없을 때 Enter 는 아무 일도 하지 않는다.",
    "Esc 를 누르면 입력값은 그대로 두고 목록만 닫는다. 다시 입력하면 목록이 열린다.",
  ],
  starter: `const FRUITS = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Pineapple"];

export default function App() {
  return (
    <div>
      <input role="combobox" aria-label="과일 검색" aria-expanded={false} />
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const input = () => screen.getByRole("combobox", { name: "과일 검색" }) as HTMLInputElement;
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const key = (k: string) => fireEvent.keyDown(input(), { key: k, code: k });
const options = () => screen.queryAllByRole("option").map((o) => o.textContent);
const selected = () => screen.queryAllByRole("option").map((o) => o.getAttribute("aria-selected"));

test("입력값을 포함하는 항목만 대소문자 없이 보여 준다", () => {
  render(<App />);
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input().getAttribute("aria-expanded")).toBe("false");
  type("ap");
  expect(options()).toEqual(["Apple", "Apricot", "Grape", "Pineapple"]);
  expect(input().getAttribute("aria-expanded")).toBe("true");
  type("");
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("일치하는 항목이 없으면 결과 없음", () => {
  render(<App />);
  type("zzz");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(screen.getByText("결과 없음")).toBeTruthy();
});

test("ArrowDown 과 ArrowUp 으로 강조를 옮기고 끝에서 돈다", () => {
  render(<App />);
  type("b");
  expect(options()).toEqual(["Banana", "Blueberry"]);
  expect(selected()).toEqual(["false", "false"]);
  key("ArrowDown");
  expect(selected()).toEqual(["true", "false"]);
  key("ArrowDown");
  expect(selected()).toEqual(["false", "true"]);
  key("ArrowDown");
  expect(selected()).toEqual(["true", "false"]);
  key("ArrowUp");
  expect(selected()).toEqual(["false", "true"]);
});

test("처음 ArrowUp 은 마지막 항목을 강조한다", () => {
  render(<App />);
  type("ap");
  key("ArrowUp");
  expect(selected()).toEqual(["false", "false", "false", "true"]);
});

test("입력값이 바뀌면 강조가 사라진다", () => {
  render(<App />);
  type("a");
  key("ArrowDown");
  key("ArrowDown");
  type("ap");
  expect(selected()).toEqual(["false", "false", "false", "false"]);
});

test("Enter 는 강조된 항목을 고르고 목록을 닫는다", () => {
  render(<App />);
  type("ap");
  key("Enter");
  expect(input().value).toBe("ap");
  key("ArrowDown");
  key("ArrowDown");
  key("Enter");
  expect(input().value).toBe("Apricot");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input().getAttribute("aria-expanded")).toBe("false");
});

test("항목을 클릭해도 고른다", () => {
  render(<App />);
  type("ch");
  fireEvent.click(screen.getByRole("option", { name: "Cherry" }));
  expect(input().value).toBe("Cherry");
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("Esc 는 목록만 닫고, 다시 입력하면 열린다", () => {
  render(<App />);
  type("gr");
  key("Escape");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input().value).toBe("gr");
  type("g");
  expect(options()).toEqual(["Grape"]);
});
`,
  solution: `import { useId, useState } from "react";

const FRUITS = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Pineapple"];

export default function App() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // useId keeps ids unique when the component is rendered more than once.
  const listId = useId();
  const optionId = (i: number) => listId + "-" + i;

  const matches = query ? FRUITS.filter((f) => f.toLowerCase().includes(query.toLowerCase())) : [];
  const showList = open && matches.length > 0;

  function choose(fruit: string) {
    setQuery(fruit);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!showList) return;
    const n = matches.length;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((active + 1) % n);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(active <= 0 ? n - 1 : active - 1);
    } else if (event.key === "Enter") {
      if (active >= 0) choose(matches[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div>
      <input
        role="combobox"
        aria-label="과일 검색"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        // Focus stays in the input; this tells screen readers which option is highlighted.
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul role="listbox" id={listId}>
          {matches.map((fruit, i) => (
            <li
              key={fruit}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              onClick={() => choose(fruit)}
              style={{ background: i === active ? "#eef" : undefined, cursor: "pointer" }}
            >
              {fruit}
            </li>
          ))}
        </ul>
      )}
      {open && query && matches.length === 0 && <p>결과 없음</p>}
    </div>
  );
}
`,
};
