import type { Problem } from "../types";

const quick = `import { useImperativeHandle, useRef, useState } from "react";

export type SearchInputHandle = { focus: () => void; clear: () => void };

// React 19: ref is a plain prop on function components, no forwardRef.
export function SearchInput({ ref }: { ref?: React.Ref<SearchInputHandle> }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // The parent gets two methods, not the <input>: it cannot change value or style behind React's back.
  // [] is enough: the handle only uses a ref and a state setter, both stable.
  useImperativeHandle(
    ref,
    () => ({
      focus: () => inputRef.current?.focus(),
      clear: () => setQuery(""),
    }),
    []
  );

  return (
    <div>
      <input
        ref={inputRef}
        type="search"
        aria-label="검색"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
        >
          지우기
        </button>
      )}
    </div>
  );
}

export default function App() {
  const search = useRef<SearchInputHandle>(null);

  return (
    <div>
      <SearchInput ref={search} />
      <button type="button" onClick={() => search.current?.focus()}>
        검색창으로 이동
      </button>
      <button type="button" onClick={() => search.current?.clear()}>
        검색어 지우기
      </button>
    </div>
  );
}
`;

const practical = `import { useImperativeHandle, useRef, useState } from "react";

export type SearchInputHandle = { focus: () => void; clear: () => void };

type SearchInputProps = Omit<React.ComponentProps<"input">, "ref" | "type" | "value" | "defaultValue" | "onChange"> & {
  ref?: React.Ref<SearchInputHandle>;
  label?: string;
  onQueryChange?: (query: string) => void;
};

export function SearchInput({ ref, label = "검색", onQueryChange, ...inputProps }: SearchInputProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // One path for every change, so clear() from the parent also reaches onQueryChange.
  function update(next: string) {
    setQuery(next);
    onQueryChange?.(next);
  }

  // onQueryChange is a dep: without it, clear() would call a stale callback.
  // A new handle per render is fine; the parent reads ref.current at call time.
  useImperativeHandle(
    ref,
    () => ({
      focus: () => inputRef.current?.focus(),
      clear: () => {
        setQuery("");
        onQueryChange?.("");
      },
    }),
    [onQueryChange]
  );

  return (
    <div role="search">
      <input
        {...inputProps}
        ref={inputRef}
        type="search"
        aria-label={label}
        value={query}
        onChange={(event) => update(event.target.value)}
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            update("");
            // Keep the keyboard user in the field after the button disappears.
            inputRef.current?.focus();
          }}
        >
          지우기
        </button>
      )}
    </div>
  );
}

export default function App() {
  const search = useRef<SearchInputHandle>(null);
  const [query, setQuery] = useState("");

  return (
    <div>
      <SearchInput ref={search} placeholder="상품 이름" onQueryChange={setQuery} />
      <button type="button" onClick={() => search.current?.focus()}>
        검색창으로 이동
      </button>
      <button type="button" onClick={() => search.current?.clear()}>
        검색어 지우기
      </button>
      <p>{query ? "검색어: " + query : "검색어 없음"}</p>
    </div>
  );
}
`;

export const imperativeHandle: Problem = {
  id: "pattern-imperative-handle",
  title: "ref 로 메서드만 열어 주기",
  category: "디자인 패턴",
  minutes: 15,
  summary: "SearchInput 이 부모에게 input 대신 focus() 와 clear() 만 ref 로 넘기게 한다.",
  requirements: [
    'SearchInput 을 named export 로 만든다. aria-label 이 "검색"인 input type="search" 를 그리고, 입력한 글자는 내부 state 로 관리한다.',
    '글자가 있을 때만 "지우기" 버튼을 보여 준다. 누르면 입력을 비우고 input 에 포커스를 준다.',
    "SearchInput 은 ref prop 으로 focus(), clear() 두 메서드만 가진 객체를 넘긴다. input DOM 요소를 그대로 넘기지 않는다.",
    'focus() 는 input 에 포커스를 주고, clear() 는 입력과 내부 state 를 비운다("지우기" 버튼도 사라진다).',
    "객체 ref(useRef, createRef)와 콜백 ref 모두 동작하고, 언마운트하면 ref 가 null 로 돌아간다.",
    'App 은 SearchInput 과 "검색창으로 이동", "검색어 지우기" 버튼을 그리고, 각각 ref 로 focus(), clear() 를 부른다.',
  ],
  reference: {
    label: "react.dev: useImperativeHandle",
    url: "https://react.dev/reference/react/useImperativeHandle",
  },
  starter: `import { useState } from "react";

export type SearchInputHandle = { focus: () => void; clear: () => void };

export function SearchInput() {
  const [query, setQuery] = useState("");

  return (
    <div>
      <input type="search" aria-label="검색" value={query} onChange={(event) => setQuery(event.target.value)} />
      {query && (
        <button type="button" onClick={() => setQuery("")}>
          지우기
        </button>
      )}
    </div>
  );
}

export default function App() {
  return (
    <div>
      <SearchInput />
      <button type="button">검색창으로 이동</button>
      <button type="button">검색어 지우기</button>
    </div>
  );
}
`,
  tests: `import { createRef } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect } from "./lcp";
import App, { SearchInput } from "./App";

type Handle = { focus: () => void; clear: () => void };

const input = () => screen.getByLabelText("검색") as HTMLInputElement;
const clearButton = () => screen.queryByRole("button", { name: "지우기" });
const type = (value: string) => fireEvent.change(input(), { target: { value } });

// The preview runs in a cross-origin iframe, where Chrome ignores focus() until the user
// interacts with it, so document.activeElement cannot be trusted. Record focus() calls instead.
let lastFocused: Element | null = null;
const realFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
  lastFocused = this;
  return realFocus.call(this, options);
};

test("ref 로 focus 와 clear 함수를 받는다", () => {
  const ref = createRef<Handle>();
  render(<SearchInput ref={ref} />);
  expect(typeof ref.current?.focus).toBe("function");
  expect(typeof ref.current?.clear).toBe("function");
});

test("handle 은 DOM 요소가 아니다", () => {
  const ref = createRef<Handle>();
  render(<SearchInput ref={ref} />);
  const handle = ref.current as unknown as object;
  expect(handle instanceof HTMLElement).toBe(false);
  expect("value" in handle).toBe(false);
  expect("style" in handle).toBe(false);
});

test("focus() 를 부르면 input 에 포커스가 간다", () => {
  const ref = createRef<Handle>();
  render(<SearchInput ref={ref} />);
  lastFocused = null;
  act(() => ref.current?.focus());
  expect(lastFocused).toBe(input());
});

test("clear() 를 부르면 입력과 내부 state 가 비워진다", () => {
  const ref = createRef<Handle>();
  render(<SearchInput ref={ref} />);
  type("리액트");
  expect(clearButton()).toBeTruthy();
  act(() => ref.current?.clear());
  expect(input().value).toBe("");
  expect(clearButton()).toBeNull();
  type("뷰");
  expect(input().value).toBe("뷰");
});

test("콜백 ref 도 동작하고, 언마운트하면 null 을 받는다", () => {
  const got: { current: Handle | null } = { current: null };
  const { unmount } = render(
    <SearchInput
      ref={(handle: Handle | null) => {
        got.current = handle;
      }}
    />
  );
  expect(typeof got.current?.clear).toBe("function");
  unmount();
  expect(got.current).toBeNull();
});

test("지우기 버튼은 글자가 있을 때만 보이고, 누르면 비우고 포커스를 준다", () => {
  render(<SearchInput />);
  expect(clearButton()).toBeNull();
  type("abc");
  lastFocused = null;
  fireEvent.click(clearButton() as HTMLElement);
  expect(input().value).toBe("");
  expect(clearButton()).toBeNull();
  expect(lastFocused).toBe(input());
});

test("App 의 버튼이 ref 로 focus() 와 clear() 를 부른다", () => {
  render(<App />);
  lastFocused = null;
  fireEvent.click(screen.getByRole("button", { name: "검색창으로 이동" }));
  expect(lastFocused).toBe(input());
  type("노트북");
  fireEvent.click(screen.getByRole("button", { name: "검색어 지우기" }));
  expect(input().value).toBe("");
  expect(clearButton()).toBeNull();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 패턴의 핵심(ref 를 prop 으로 받고, 메서드만 열어 주기)을 보여 줄 때.",
      points: [
        "React 19 에서는 ref 가 일반 prop 이라 forwardRef 없이 { ref } 로 받는다.",
        "useImperativeHandle 로 { focus, clear } 만 넘긴다. 부모는 input.value 를 직접 바꿔 내부 state 와 어긋나게 만들 수 없다.",
        "clear() 는 DOM 값이 아니라 state 를 비운다. 그래야 '지우기' 버튼처럼 state 로 그린 UI 도 함께 사라진다.",
        "deps 는 [] 다. handle 이 쓰는 ref 와 setQuery 는 렌더가 바뀌어도 같은 값이다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "검색창이 여러 화면에서 쓰이고, 부모가 검색어 변화도 알아야 할 때.",
      points: [
        "나머지 input 속성(placeholder, name 등)은 ...props 로 넘기되, type, value, onChange 처럼 내부 동작을 깨는 것은 타입에서 뺀다.",
        "부모의 clear() 도 사용자가 지운 것과 같이 onQueryChange(\"\") 를 부른다. 어느 길로 지워도 부모가 아는 검색어가 같다.",
        "handle 이 onQueryChange 를 쓰므로 deps 에 넣는다. 빼면 오래된 콜백을 부르는 버그가 생긴다.",
        "role=\"search\" 로 감싸서 스크린리더의 랜드마크 목록에 검색 영역으로 나온다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "input DOM 을 ref 로 그대로 넘기지 않고 handle 로 좁힌 이유는?",
      answer:
        "DOM 을 통째로 넘기면 부모가 input.value 를 직접 바꾸거나 style, 이벤트를 건드릴 수 있다. value 를 직접 바꾸면 React 의 query state 는 그대로라 화면과 state 가 어긋나고, 이번 문제의 '지우기' 버튼이 남는 식의 버그가 생긴다. handle 로 좁히면 부모가 할 수 있는 일이 focus 와 clear 로 정해지고, 내부 구현(input 을 textarea 로 바꾸는 등)을 바꿔도 부모 코드가 깨지지 않는다.",
    },
    {
      question: "명령형 API 는 언제 쓰고 언제 피해야 하나요?",
      answer:
        "react.dev 는 props 로 표현할 수 없는 동작, 예를 들어 포커스, 스크롤, 텍스트 선택, 애니메이션 시작에만 ref 를 쓰라고 한다. 모달의 open()/close() 처럼 상태로 표현할 수 있는 것은 isOpen prop 으로 넘기는 게 맞다. 명령형으로 만들면 부모가 '지금 열려 있는지'를 알 수 없고, 렌더 결과가 props 만으로 정해지지 않아 추적이 어려워진다. clear() 도 엄밀히는 상태 변경이라, 부모가 검색어를 이미 가지고 있다면 value 로 제어하는 편이 더 단순하다.",
    },
    {
      question: "React 19 에서 forwardRef 는 어떻게 되었나요?",
      answer:
        "함수 컴포넌트가 ref 를 일반 prop 으로 받을 수 있게 되어 forwardRef 가 필요 없어졌다. React 팀은 이후 버전에서 forwardRef 를 deprecated 로 만들 예정이라고 밝혔다. 타입은 props 에 ref?: React.Ref<Handle> 을 적으면 된다. 같은 버전에서 콜백 ref 가 정리 함수를 반환할 수 있게 되어, 반환하면 언마운트 때 null 로 다시 불리는 대신 그 정리 함수가 불린다. 클래스 컴포넌트에서는 ref 가 여전히 인스턴스를 가리키고 props 로 오지 않는다.",
    },
    {
      question: "useImperativeHandle 의 deps 를 빼면 어떻게 되나요?",
      answer:
        "렌더할 때마다 handle 이 새로 만들어진다. 객체 ref 면 ref.current 가 새 객체로 바뀌고, 콜백 ref 면 렌더마다 null 로 한 번, 새 handle 로 한 번 불린다. 부모가 ref.current 를 호출 시점에 읽는다면 동작은 같지만, handle 을 useEffect 의 의존성으로 쓰거나 콜백 ref 에서 무거운 일을 한다면 매번 다시 돈다. handle 이 props 나 state 를 쓰면 그 값을 deps 에 넣어야 오래된 값을 부르지 않는다.",
    },
    {
      question: "검색어를 부모가 value/onChange 로 제어하면 handle 이 필요 없지 않나요?",
      answer:
        "clear() 는 필요 없어진다. 부모가 setQuery(\"\") 를 부르면 되기 때문이다. 하지만 focus() 는 상태가 아니라 브라우저에 시키는 동작이라 여전히 ref 가 필요하다. 그래서 흔한 설계는 값은 value/onChange 로 제어하고, ref 로는 focus 같은 DOM 동작만 여는 것이다. 이 문제처럼 값을 안에 두는 설계는 부모가 검색어를 몰라도 되는 단순한 화면에 맞다.",
    },
  ],
};
