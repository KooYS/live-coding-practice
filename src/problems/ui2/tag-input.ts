import type { Problem } from "../types";

const quick = `import { useState } from "react";

export default function App() {
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState("");

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    // Keys pressed while a Korean syllable is being composed belong to the IME.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      const tag = text.trim();
      if (tag) setTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
      setText("");
    } else if (event.key === "Backspace" && text === "") {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  return (
    <div>
      <ul>
        {tags.map((tag) => (
          // Tags are unique, so the tag itself is a stable key.
          <li key={tag}>
            <span>{tag}</span>
            <button aria-label={tag + " 삭제"} onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}>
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
`;

const practical = `import { useRef, useState } from "react";

export default function App() {
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    // Keys pressed while a Korean syllable is being composed belong to the IME.
    // Safari sends the Enter that ends composition after compositionend, so isComposing
    // is already false there; keyCode 229 still marks it as a key the IME handled.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter") {
      // Keeps a surrounding form from submitting.
      event.preventDefault();
      const tag = text.trim();
      if (tag) setTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
      setText("");
    } else if (event.key === "Backspace" && text === "" && !event.repeat) {
      // Holding Backspace to clear the text should stop at the empty input, not eat the tags.
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function remove(tag: string) {
    const index = tags.indexOf(tag);
    // The pressed × is about to disappear; send focus to a neighbour's × or back to the input.
    const neighbour = tags[index + 1] ?? tags[index - 1];
    setTags((prev) => prev.filter((t) => t !== tag));
    const target = neighbour === undefined ? undefined : removeButtons.current.get(neighbour);
    (target ?? inputRef.current)?.focus();
  }

  return (
    <div>
      <ul aria-label="태그 목록">
        {tags.map((tag) => (
          <li key={tag}>
            <span>{tag}</span>
            <button
              ref={(el) => {
                if (!el) return;
                removeButtons.current.set(tag, el);
                return () => {
                  removeButtons.current.delete(tag);
                };
              }}
              type="button"
              aria-label={tag + " 삭제"}
              onClick={() => remove(tag)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={inputRef}
        aria-label="태그 입력"
        placeholder="태그를 입력하고 Enter"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 Enter 추가, 중복 막기, × 삭제, Backspace 삭제, 한글 조합을 통과시켜야 할 때.",
      points: [
        "한글 조합 중(nativeEvent.isComposing)이면 keydown 을 통째로 무시한다. 조합을 끝내는 Enter 와 자모를 지우는 Backspace 가 태그를 건드리지 않는다.",
        "태그는 trim 한 값으로 비교하고 저장한다. 중복 확인은 함수형 업데이트 안에서 최신 목록으로 한다.",
        "중복이어서 추가하지 않아도 입력창은 비운다. 이미 있는 태그라는 것은 목록에 보이므로 다시 칠 필요가 없다.",
        "태그는 중복이 없으니 태그 자체를 key 로 쓴다.",
        "빠진 것: Safari 의 조합 끝 Enter 와 × 를 누른 뒤의 포커스. 면접에서는 'keyCode 229 도 함께 막고, 지운 뒤에는 옆 태그나 입력창으로 포커스를 옮긴다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 한글 입력, 키보드 사용, form 안에서의 동작을 물을 때.",
      points: [
        "isComposing 과 함께 keyCode 229 를 본다. Safari 는 조합을 끝내는 Enter 의 keydown 을 compositionend 뒤에 보내서 isComposing 이 이미 false 다. 229 는 IME 가 처리한 키라는 표시다.",
        "× 를 누르면 그 버튼이 사라지므로, 지우기 전에 옆 태그(뒤, 없으면 앞)를 정해 두고 그 × 로 포커스를 옮긴다. 남은 태그가 없으면 입력창으로 간다.",
        "Enter 는 preventDefault 한다. 이 입력창이 form 안에 들어가도 태그를 추가하다가 폼이 제출되지 않는다.",
        "Backspace 를 누르고 있을 때(event.repeat)는 태그를 지우지 않는다. 글자를 길게 눌러 지우다가 입력창이 비면 태그까지 줄줄이 지워지는 일을 막는다.",
        "× 버튼은 ref 콜백으로 Map 에 등록하고 React 19 ref 정리 함수로 지운다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "isComposing 을 확인하지 않으면 실제로 무슨 일이 생기나요?",
      answer:
        "한글은 IME 가 자모를 조합하는 동안에도 keydown 이 온다. '리액트'를 치고 바로 Enter 를 누르면 Chrome 은 조합을 끝내는 Enter keydown(isComposing true)과 일반 Enter keydown 을 연달아 보낼 수 있다. 확인하지 않으면 조합 중인 keydown 에서 태그가 추가되고 입력창이 비워진 뒤, 조합이 끝나며 마지막 글자 '트'가 입력창에 다시 들어오거나 같은 Enter 가 두 번 처리된다. 모양은 브라우저와 OS 마다 조금씩 다르다. 조합 중 Backspace 도 자모를 지우는 키라서 태그를 지우면 안 된다.",
    },
    {
      question: "keyCode 는 deprecated 인데 왜 쓰나요?",
      answer:
        "Safari 를 위한 보완이다. Safari 는 조합을 끝내는 Enter 의 keydown 을 compositionend 다음에 보내서 그 시점의 isComposing 이 false 다. 대신 그 keydown 의 keyCode 가 229 라서 IME 가 처리한 키임을 알 수 있다. 다른 방법으로는 compositionstart/compositionend 이벤트로 조합 상태를 ref 에 직접 기록하는 것이 있다. 그쪽이 표준 API 만 쓰지만 코드가 더 길다.",
    },
    {
      question: "keydown 대신 keyup 이나 keypress 로 Enter 를 받으면 안 되나요?",
      answer:
        "keypress 는 deprecated 이고 Backspace 같은 문자 아닌 키에는 오지 않는다. keyup 은 기본 동작이 이미 일어난 뒤라서, form 안에 있으면 keyup 이 오기 전에 폼이 제출된다. preventDefault 로 막을 수 있는 시점은 keydown 이다. 그래서 키 처리는 keydown 에서 하고, 조합 중인 키만 걸러 낸다.",
    },
    {
      question: "'React' 와 'react' 는 같은 태그로 봐야 하나요?",
      answer:
        "기획이 정할 일이고, 정했으면 한 곳에서 처리한다. 같은 태그로 본다면 비교할 때 toLowerCase() 한 값으로 중복을 확인하고, 저장은 처음 입력한 모양을 남길지 소문자로 맞출지 정한다. 서버가 태그를 소문자로 정규화한다면 화면도 같은 규칙을 써야 '추가는 됐는데 저장하면 사라지는' 일이 없다. 지금 답안은 요구사항대로 글자가 정확히 같을 때만 중복으로 본다.",
    },
    {
      question: "이 태그 입력을 여러 폼에서 쓰려면 무엇을 바꾸나요?",
      answer:
        "태그 목록을 안에 두지 않고 value 와 onChange 로 받는 제어 컴포넌트로 바꾼다. 그래야 폼 라이브러리나 부모가 값을 읽고 초기값을 넣고 검증할 수 있다. 최대 개수, 글자 수 제한, 허용 문자 같은 규칙은 validate prop 으로 받는다. 쉼표로 구분해 붙여넣은 문자열을 여러 태그로 나누는 처리도 흔히 함께 넣는다.",
    },
  ],
};
