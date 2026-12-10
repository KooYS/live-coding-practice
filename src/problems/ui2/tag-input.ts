import type { Problem } from "../types";

export const tagInput: Problem = {
  id: "tag-input",
  title: "태그 입력",
  category: "상태와 리스트",
  minutes: 15,
  summary: "Enter 로 태그를 추가하고, × 나 Backspace 로 지우는 태그 입력창을 만든다.",
  requirements: [
    'aria-label="태그 입력" 인 input 에 글자를 쓰고 Enter 를 누르면 태그가 추가되고 input 이 비워진다.',
    "태그는 앞뒤 공백을 지운 값으로 저장한다. 빈 값이나 이미 있는 태그는 추가하지 않는다.",
    '태그마다 <li> 하나에 태그 이름과 aria-label="<태그> 삭제" 인 × 버튼을 둔다. × 를 누르면 그 태그만 지워진다.',
    "input 이 비어 있을 때 Backspace 를 누르면 마지막 태그가 지워진다. input 에 글자가 있으면 지우지 않는다.",
    "한글 조합 중(isComposing 이 true)에 눌린 Enter 는 무시한다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <ul></ul>
      <input aria-label="태그 입력" placeholder="태그를 입력하고 Enter" />
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const input = () => screen.getByLabelText("태그 입력") as HTMLInputElement;
const tags = () => screen.queryAllByRole("listitem").map((li) => (li.textContent || "").replace("×", "").trim());
function add(value: string) {
  fireEvent.change(input(), { target: { value } });
  fireEvent.keyDown(input(), { key: "Enter", code: "Enter" });
}

test("Enter 를 누르면 태그가 추가되고 input 이 비워진다", () => {
  render(<App />);
  add("react");
  add("vue");
  expect(tags()).toEqual(["react", "vue"]);
  expect(input().value).toBe("");
});

test("앞뒤 공백을 지우고, 빈 값은 추가하지 않는다", () => {
  render(<App />);
  add("  react  ");
  add("   ");
  expect(tags()).toEqual(["react"]);
});

test("이미 있는 태그는 추가하지 않는다", () => {
  render(<App />);
  add("react");
  add(" react");
  expect(tags()).toEqual(["react"]);
});

test("× 버튼은 그 태그만 지운다", () => {
  render(<App />);
  add("a");
  add("b");
  add("c");
  fireEvent.click(screen.getByRole("button", { name: "b 삭제" }));
  expect(tags()).toEqual(["a", "c"]);
});

test("빈 input 에서 Backspace 를 누르면 마지막 태그가 지워진다", () => {
  render(<App />);
  add("a");
  add("b");
  fireEvent.keyDown(input(), { key: "Backspace", code: "Backspace" });
  expect(tags()).toEqual(["a"]);
});

test("input 에 글자가 있으면 Backspace 로 태그를 지우지 않는다", () => {
  render(<App />);
  add("a");
  fireEvent.change(input(), { target: { value: "b" } });
  fireEvent.keyDown(input(), { key: "Backspace", code: "Backspace" });
  expect(tags()).toEqual(["a"]);
});

test("한글 조합 중의 Enter 는 무시한다", () => {
  render(<App />);
  fireEvent.change(input(), { target: { value: "리액트" } });
  fireEvent.keyDown(input(), { key: "Enter", code: "Enter", isComposing: true });
  expect(tags()).toEqual([]);
  fireEvent.keyDown(input(), { key: "Enter", code: "Enter" });
  expect(tags()).toEqual(["리액트"]);
});
`,
  solution: `import { useState } from "react";

export default function App() {
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState("");

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      const tag = text.trim();
      if (tag && !tags.includes(tag)) setTags([...tags, tag]);
      setText("");
    } else if (event.key === "Backspace" && text === "") {
      setTags(tags.slice(0, -1));
    }
  }

  return (
    <div>
      <ul>
        {tags.map((tag) => (
          <li key={tag}>
            <span>{tag}</span>
            <button aria-label={tag + " 삭제"} onClick={() => setTags(tags.filter((t) => t !== tag))}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <input
        aria-label="태그 입력"
        placeholder="태그를 입력하고 Enter"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
`,
};
