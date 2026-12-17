import type { Problem } from "../types";

const quick = `import { useState } from "react";

const FRUITS = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Pineapple"];

export default function App() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // Derived from query on every render, so the list can never go stale.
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
        aria-controls="fruit-list"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          // Reset here, where the input changes, not in an effect after the fact.
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul role="listbox" id="fruit-list">
          {matches.map((fruit, i) => (
            <li
              key={fruit}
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
`;

const practical = `import { useId, useState } from "react";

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

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(fruit: string) {
    setQuery(fruit);
    close();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    // Enter that finishes a Korean (IME) syllable must not pick an option.
    if (event.nativeEvent.isComposing) return;
    const n = matches.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (n === 0) return;
      event.preventDefault();
      // Arrows also reopen a list closed with Esc; active is -1 whenever it is closed.
      setOpen(true);
      if (event.key === "ArrowDown") setActive((active + 1) % n);
      else setActive(active <= 0 ? n - 1 : active - 1);
    } else if (event.key === "Enter") {
      if (!showList || active < 0) return;
      // Keeps a surrounding form from submitting.
      event.preventDefault();
      choose(matches[active]);
    } else if (event.key === "Escape") {
      if (showList) close();
    }
  }

  return (
    <div>
      <input
        role="combobox"
        aria-label="과일 검색"
        aria-autocomplete="list"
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
        onBlur={close}
      />
      {showList && (
        <ul role="listbox" id={listId} aria-label="과일 후보">
          {matches.map((fruit, i) => (
            <li
              key={fruit}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              // Blur fires before click; without this the list closes and the click lands on nothing.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(fruit)}
              style={{ background: i === active ? "#eef" : undefined, cursor: "pointer" }}
            >
              {fruit}
            </li>
          ))}
        </ul>
      )}
      {/* role="status" makes screen readers announce the empty result. */}
      {open && query && matches.length === 0 && <p role="status">결과 없음</p>}
    </div>
  );
}
`;

const scalable = `import { useId, useState } from "react";

const FRUITS = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Pineapple"];

type ComboboxOptions<T> = {
  /** Candidates for a non-empty query. Swap in a server search without touching the UI. */
  getItems: (query: string) => T[];
  /** Text written into the input when an item is chosen. */
  itemToString: (item: T) => string;
};

// Headless combobox: state, keyboard and ARIA live here, markup lives in the caller.
function useCombobox<T>({ getItems, itemToString }: ComboboxOptions<T>) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const baseId = useId();
  const listId = baseId + "-list";
  const optionId = (i: number) => baseId + "-option-" + i;

  const items = query ? getItems(query) : [];
  const isOpen = open && items.length > 0;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function select(item: T) {
    setQuery(itemToString(item));
    close();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const n = items.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (n === 0) return;
      event.preventDefault();
      setOpen(true);
      if (event.key === "ArrowDown") setActive((active + 1) % n);
      else setActive(active <= 0 ? n - 1 : active - 1);
    } else if (event.key === "Enter") {
      if (!isOpen || active < 0) return;
      event.preventDefault();
      select(items[active]);
    } else if (event.key === "Escape") {
      if (isOpen) close();
    }
  }

  return {
    items,
    isOpen,
    isEmpty: open && query !== "" && items.length === 0,
    getInputProps: () => ({
      role: "combobox",
      "aria-autocomplete": "list" as const,
      "aria-expanded": isOpen,
      "aria-controls": isOpen ? listId : undefined,
      "aria-activedescendant": isOpen && active >= 0 ? optionId(active) : undefined,
      value: query,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        setQuery(event.target.value);
        setOpen(true);
        setActive(-1);
      },
      onKeyDown,
      onBlur: close,
    }),
    getListProps: () => ({ role: "listbox", id: listId }),
    getOptionProps: (index: number) => ({
      role: "option",
      id: optionId(index),
      "aria-selected": index === active,
      onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
      onClick: () => select(items[index]),
    }),
    isActive: (index: number) => index === active,
  };
}

function filterFruits(query: string) {
  const q = query.toLowerCase();
  return FRUITS.filter((fruit) => fruit.toLowerCase().includes(q));
}

const fruitToString = (fruit: string) => fruit;

export default function App() {
  const combo = useCombobox({ getItems: filterFruits, itemToString: fruitToString });

  return (
    <div>
      <input aria-label="과일 검색" {...combo.getInputProps()} />
      {combo.isOpen && (
        <ul {...combo.getListProps()}>
          {combo.items.map((fruit, i) => (
            <li
              key={fruit}
              {...combo.getOptionProps(i)}
              style={{ background: combo.isActive(i) ? "#eef" : undefined, cursor: "pointer" }}
            >
              {fruit}
            </li>
          ))}
        </ul>
      )}
      {combo.isEmpty && <p role="status">결과 없음</p>}
    </div>
  );
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 필터, 방향키, Enter, Esc 를 모두 통과시켜야 할 때. 스크린리더 연결은 말로 덧붙인다.",
      points: [
        "state 는 입력값, 열림 여부, 강조 인덱스 세 개뿐이다. 후보 목록은 입력값에서 매번 계산해서 따로 맞출 일이 없다.",
        "열림(open)과 보임(showList)을 나눈다. Esc 로 닫은 뒤에도 입력값은 남고, 다시 입력하면 열린다.",
        "강조 초기화는 onChange 안에서 한다. 이펙트로 하면 이전 인덱스로 한 번 렌더된 뒤에야 고쳐진다.",
        "빠진 것: aria-activedescendant. 포커스가 input 에 있어서 스크린리더는 어느 항목이 강조됐는지 모른다. 면접에서는 'option 에 id 를 붙이고 input 의 aria-activedescendant 로 가리키는 게 다음 단계'라고 말한다. aria-controls 는 combobox 의 필수 속성이라 빠른 답안에도 넣는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 접근성이나 실제 입력 환경을 물을 때.",
      points: [
        "WAI-ARIA combobox 패턴대로 aria-controls, aria-activedescendant, aria-autocomplete 를 단다. id 는 useId 로 만들어 컴포넌트가 두 개여도 겹치지 않는다.",
        "IME 조합 중인 키 입력(isComposing)은 무시한다. 한글을 치다 Enter 로 글자를 확정할 때 강조된 항목이 같이 선택되는 일을 막는다.",
        "input 밖을 누르면(blur) 목록을 닫는다. 대신 option 의 mousedown 기본 동작을 막아서, 클릭보다 blur 가 먼저 와 목록이 사라지는 문제를 피한다.",
        "Esc 로 닫은 뒤에도 방향키로 다시 열 수 있다. 키보드만 쓰는 사람이 글자를 지웠다 다시 칠 필요가 없다.",
        "\"결과 없음\" 은 role=\"status\" 로 둬서 스크린리더가 읽는다. Enter 로 고를 때는 preventDefault 로 바깥 form 제출을 막는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "검색창, 주소 입력, 태그 입력처럼 자동완성이 여러 곳에 생기고 후보의 출처와 모양이 제각각일 때.",
      points: [
        "useCombobox 훅이 상태, 키보드, ARIA 를 맡고 화면은 getInputProps, getOptionProps 를 펼치기만 한다. downshift 같은 라이브러리와 같은 구조다.",
        "후보는 getItems 로 받고 itemToString 으로 글자로 바꾼다. 항목이 문자열이 아닌 객체여도 같은 훅을 쓴다.",
        "키보드 규칙과 IME 처리가 한 곳에 있어서, 한 군데 고치면 모든 자동완성에 반영된다.",
        "지금 과한 이유: 자동완성이 하나뿐이면 prop getter 를 거쳐 읽어야 해서 코드를 따라가기 어려워진다.",
        "+ 로 바뀌는 조건: 같은 동작의 입력창이 두 곳 이상 생기거나, 후보를 서버에서 받아 와 디바운스와 요청 취소를 붙여야 할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "방향키로 움직일 때 포커스를 option 으로 옮기지 않고 aria-activedescendant 를 쓰는 이유는?",
      answer:
        "사용자는 방향키로 고르다가도 계속 글자를 칠 수 있어야 한다. 포커스를 option 으로 옮기면 입력이 끊기고 커서 위치도 잃는다. 그래서 실제 포커스는 input 에 두고, aria-activedescendant 로 '지금 가상으로 포커스된 항목'을 스크린리더에 알린다. 반대로 메뉴처럼 글자 입력이 없는 목록은 포커스를 항목으로 직접 옮기는 편이 단순하다.",
    },
    {
      question: "입력이 바뀔 때 강조를 useEffect(() => setActive(-1), [query]) 로 초기화하면 안 되나요?",
      answer:
        "동작은 하지만 순서가 틀린다. 입력이 바뀐 렌더에서는 이전 인덱스가 새 목록에 그대로 적용되어 엉뚱한 항목이 강조되거나 범위를 벗어나고, 이펙트가 돈 뒤에 한 번 더 렌더된다. 강조가 바뀌는 원인은 입력 이벤트이므로 onChange 에서 함께 바꾸는 것이 맞다. 이펙트는 외부 시스템과 맞출 때 쓴다.",
    },
    {
      question: "한글로 검색하다 Enter 를 누르면 무슨 문제가 생기나요?",
      answer:
        "한글은 IME 로 조합하는 동안에도 keydown 이 온다. 조합 중에 Enter 를 누르면 브라우저는 글자를 확정하면서 keydown 도 보내서, 처리하지 않으면 강조된 항목이 선택되고 마지막 글자가 한 번 더 들어가는 일이 생긴다. event.nativeEvent.isComposing 이 true 면 무시한다. 오래된 Safari 처럼 isComposing 이 부정확한 환경을 위해 keyCode 229 를 함께 보기도 한다.",
    },
    {
      question: "후보를 서버에서 받아 온다면 무엇을 바꾸나요?",
      answer:
        "세 가지를 붙인다. 첫째, 디바운스로 입력이 200~300ms 멈춘 뒤에 요청한다. 둘째, AbortController 로 이전 요청을 취소하거나 응답의 query 를 비교해서, 늦게 온 예전 응답이 최신 결과를 덮지 않게 한다. 셋째, 로딩 상태를 보여 주고 같은 query 결과는 캐시한다. 확장 대비 답안이라면 getItems 자리만 비동기 소스로 바꾸면 된다.",
    },
    {
      question: "목록을 닫을 때 onBlur 대신 document 에 클릭 리스너를 다는 방법은요?",
      answer:
        "바깥 클릭 리스너는 마우스만 잡는다. Tab 으로 다음 요소로 넘어갈 때는 클릭이 없어서 목록이 열린 채로 남는다. blur 는 마우스와 키보드를 모두 잡지만, option 을 누를 때 click 보다 blur 가 먼저 와서 목록이 사라진다. 그래서 option 의 mousedown 기본 동작을 막아 input 이 포커스를 잃지 않게 한다. setTimeout 으로 닫기를 늦추는 방법은 타이밍에 기대서 피한다.",
    },
  ],
};
