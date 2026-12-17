import type { Problem } from "./types";

const quick = `import { useState } from "react";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pineapple"];

export default function App() {
  const [query, setQuery] = useState("");
  // Derived during render: the filtered list is never its own state.
  const keyword = query.trim().toLowerCase();
  const matched = FRUITS.filter((fruit) => fruit.toLowerCase().includes(keyword));

  return (
    <div>
      <input placeholder="검색" value={query} onChange={(e) => setQuery(e.target.value)} />
      {matched.length === 0 ? (
        <p>결과 없음</p>
      ) : (
        <ul>
          {matched.map((fruit) => (
            <li key={fruit}>{fruit}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
`;

const practical = `import { useId, useState } from "react";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pineapple"];

// Wraps the first match in <mark>. The text content stays the same, only split into pieces.
function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const at = keyword ? text.toLowerCase().indexOf(keyword) : -1;
  if (at === -1) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + keyword.length)}</mark>
      {text.slice(at + keyword.length)}
    </>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const keyword = query.trim().toLowerCase();
  const matched = keyword ? FRUITS.filter((fruit) => fruit.toLowerCase().includes(keyword)) : FRUITS;

  return (
    <div>
      {/* A placeholder disappears while typing; a label stays and names the input. */}
      <label htmlFor={inputId}>과일 검색</label>
      <input
        id={inputId}
        type="search"
        placeholder="검색"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {/* Always mounted, so screen readers announce the count when it changes. */}
      <p role="status">{matched.length === 0 ? "결과 없음" : matched.length + "개 결과"}</p>
      {matched.length > 0 && (
        <ul>
          {matched.map((fruit) => (
            <li key={fruit}>
              <Highlight text={fruit} keyword={keyword} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
`;

const scalable = `import { memo, useDeferredValue, useState } from "react";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pineapple"];

// memo: while the deferred keyword lags behind, a keystroke re-renders the input only.
const Results = memo(function Results({ keyword }: { keyword: string }) {
  const matched = FRUITS.filter((fruit) => fruit.toLowerCase().includes(keyword));
  if (matched.length === 0) return <p>결과 없음</p>;
  return (
    <ul>
      {matched.map((fruit) => (
        <li key={fruit}>{fruit}</li>
      ))}
    </ul>
  );
});

export default function App() {
  const [query, setQuery] = useState("");
  const keyword = query.trim().toLowerCase();
  // The input updates at once; the list re-renders with the new keyword in a background
  // render that React drops if another keystroke arrives first.
  const deferredKeyword = useDeferredValue(keyword);
  const stale = keyword !== deferredKeyword;

  return (
    <div>
      <input placeholder="검색" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div style={{ opacity: stale ? 0.6 : 1 }}>
        <Results keyword={deferredKeyword} />
      </div>
    </div>
  );
}
`;

export const searchFilter: Problem = {
  id: "search-filter",
  title: "검색 필터",
  category: "상태와 리스트",
  minutes: 10,
  summary: "입력한 글자가 들어간 항목만 보여 주는 목록을 만든다.",
  requirements: [
    "처음에는 FRUITS 의 모든 항목을 li 로 보여 준다.",
    '입력창(placeholder "검색")에 쓴 글자가 들어간 항목만 남긴다.',
    "대소문자를 구분하지 않고, 검색어 앞뒤 공백은 무시한다.",
    '맞는 항목이 없으면 li 없이 "결과 없음" 문구를 보여 준다.',
  ],
  starter: `const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pineapple"];

export default function App() {
  return (
    <div>
      <input placeholder="검색" />
      <ul>
        {FRUITS.map((fruit) => (
          <li key={fruit}>{fruit}</li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const type = (value: string) =>
  fireEvent.change(screen.getByPlaceholderText("검색"), { target: { value } });

test("처음에는 7개를 모두 보여 준다", () => {
  render(<App />);
  expect(names()).toHaveLength(7);
});

test("글자가 들어간 항목만 남긴다", () => {
  render(<App />);
  type("an");
  expect(names()).toEqual(["Banana", "Mango", "Orange"]);
});

test("대소문자를 구분하지 않는다", () => {
  render(<App />);
  type("APP");
  expect(names()).toEqual(["Apple", "Pineapple"]);
});

test("검색어 앞뒤 공백은 무시한다", () => {
  render(<App />);
  type("  cherry ");
  expect(names()).toEqual(["Cherry"]);
});

test("맞는 항목이 없으면 결과 없음을 보여 준다", () => {
  render(<App />);
  type("zzz");
  expect(names()).toHaveLength(0);
  expect(screen.getByText("결과 없음")).toBeTruthy();
});

test("검색어를 지우면 전체가 다시 나온다", () => {
  render(<App />);
  type("zzz");
  type("");
  expect(names()).toHaveLength(7);
  expect(screen.queryByText("결과 없음")).toBeNull();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 필터, 대소문자, 공백, 결과 없음을 통과시켜야 할 때.",
      points: [
        "state 는 입력값 하나다. 걸러진 목록은 렌더 중에 계산하고 state 로 따로 두지 않는다.",
        "검색어와 항목을 둘 다 toLowerCase 로 맞추고, 검색어만 trim 한다. 앞뒤 공백 규칙이 한 줄에 모인다.",
        "입력값(query)은 사용자가 친 그대로 두고, 비교용 keyword 만 다듬는다. 입력칸에서 공백이 사라지지 않는다.",
        "결과가 없으면 ul 대신 문구를 그린다. 빈 ul 을 남기지 않는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "검색창이 실제 화면에 놓일 때, 또는 '스크린리더 사용자는 결과가 바뀐 걸 어떻게 아나요?'를 물을 때.",
      points: [
        "placeholder 는 입력하면 사라지므로 label 로 이름을 따로 준다. type=\"search\" 로 모바일 키보드에 검색 버튼이 뜨고 Esc 로 지울 수 있다.",
        "결과 개수를 role=\"status\" 에 쓴다. 이 요소는 항상 있어서, 글자가 바뀔 때마다 스크린리더가 '3개 결과', '결과 없음'을 읽는다.",
        "찾은 부분을 <mark> 로 감싼다. 글자를 조각으로 나눌 뿐이라 li 의 텍스트는 그대로다.",
        "검색어가 비었으면 filter 를 건너뛰고 원래 배열을 쓴다. 빈 문자열은 모든 문자열에 포함되므로 결과는 같다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "목록이 수천 개이고 행이 무거워서, 글자를 칠 때 입력이 버벅이는 게 측정으로 확인됐을 때.",
      points: [
        "useDeferredValue 로 입력칸은 바로 바꾸고, 목록은 뒤따라오는 낮은 우선순위 렌더로 그린다. 새 글자가 들어오면 React 가 그리던 목록 렌더를 버린다.",
        "Results 를 memo 로 감싼다. 그래야 글자를 칠 때의 급한 렌더에서 목록이 옛 keyword 그대로라 건너뛰어진다. memo 가 없으면 지연이 효과가 없다.",
        "keyword 와 지연된 값이 다르면 목록을 흐리게 해서 아직 갱신 중임을 보여 준다.",
        "지금 과한 이유: 과일 7개는 필터와 렌더가 1ms 도 안 걸려서 늦출 것이 없다.",
        "+ 로 바뀌는 조건: 목록이 커서 입력 지연이 Performance 패널에서 보일 때. 서버 검색이라면 이게 아니라 디바운스와 이전 요청 취소가 답이다. 행이 수만 개면 가상 리스트(TanStack Virtual)도 같이 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "걸러진 목록을 useState 에 두고 useEffect 로 갱신하면 안 되나요?",
      answer:
        "동작은 하지만 두 가지가 나빠진다. 입력이 바뀌면 옛 목록으로 한 번 그린 뒤 effect 가 setState 를 해서 한 번 더 그린다. 그리고 query 와 목록이라는 두 출처를 맞춰야 해서, 원본 목록이 props 로 바뀌는 경우를 빠뜨리기 쉽다. 다른 state 에서 계산할 수 있는 값은 렌더 중에 계산한다. 계산이 무거우면 useMemo 로 감싼다.",
    },
    {
      question: "key 를 index 가 아니라 과일 이름으로 한 이유는?",
      answer:
        "필터가 걸리면 같은 항목의 위치가 바뀐다. index 를 key 로 쓰면 'Banana' 가 있던 0번 li 가 'Mango' 를 그리게 되어, li 안에 상태나 애니메이션이 있으면 엉뚱한 항목에 남는다. 이름은 목록 안에서 유일하고 필터와 관계없이 같은 항목을 가리킨다. 이름이 겹칠 수 있는 실데이터라면 id 를 쓴다.",
    },
    {
      question: "디바운스와 useDeferredValue 는 언제 각각 쓰나요?",
      answer:
        "디바운스는 일을 '덜 하게' 만든다. 입력이 멈출 때까지 기다리므로 서버 요청 수를 줄이는 데 맞고, 대신 정해 둔 시간만큼 항상 늦다. useDeferredValue 는 일을 줄이지 않고 '나중에, 끊길 수 있게' 한다. 빠른 기기에서는 바로 반영되고 느린 기기에서만 늦어지며, 고정 지연이 없다. 로컬 데이터를 거르는 렌더가 무거우면 useDeferredValue, 네트워크 요청이면 디바운스다.",
    },
    {
      question: "toLowerCase 로 비교하면 모든 언어에서 맞나요?",
      answer:
        "영문 과일 이름에는 충분하지만 일반적으로는 아니다. 터키어의 I/ı 처럼 지역마다 대소문자 규칙이 다르고, 'é' 처럼 조합 방식이 다른 같은 글자는 normalize('NFC') 로 맞춰야 한다. 악센트를 무시하려면 Intl.Collator 의 sensitivity: 'base' 를 쓴다. 한글은 대소문자가 없지만 초성 검색(ㅅㄱ → 사과)을 원하면 글자를 초성으로 분해해 비교하는 별도 처리가 필요하다.",
    },
    {
      question: "검색어를 URL(?q=apple)에 두면 어떤 점이 좋고 무엇을 조심하나요?",
      answer:
        "새로고침, 뒤로 가기, 링크 공유에서 검색 결과가 유지된다. 대신 URL 을 유일한 출처로 삼아야 state 와 어긋나지 않는다. 글자마다 기록이 쌓이지 않게 history.replaceState(또는 라우터의 replace)를 쓰고, 한글 조합 중에 URL 을 갱신하면 입력이 끊길 수 있어 입력칸은 로컬 state 로 두고 URL 반영만 늦추는 경우가 많다.",
    },
  ],
};
