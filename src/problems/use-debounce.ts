import type { Problem } from "./types";

const quick = `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    // value 가 또 바뀌면 이전 타이머를 지운다. 마지막 값의 타이머만 살아남는다.
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

export default function App() {
  const [text, setText] = useState("");
  const debounced = useDebounce(text, 300);

  return (
    <div>
      <input placeholder="검색어" value={text} onChange={(e) => setText(e.target.value)} />
      <p data-testid="debounced">{debounced}</p>
    </div>
  );
}
`;

const practical = `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    // value 가 또 바뀌면 이전 타이머를 지운다. 마지막 값의 타이머만 살아남는다.
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

// 서버 대신 쓰는 가짜 검색 함수다.
const WORDS = ["react", "redux", "remix", "recoil", "relay"];
const search = (query: string) =>
  new Promise<string[]>((resolve) =>
    setTimeout(() => resolve(WORDS.filter((word) => word.startsWith(query))), 300)
  );

type Result = { query: string; items: string[] | null };

export default function App() {
  const [text, setText] = useState("");
  const debounced = useDebounce(text, 300);
  // 앞뒤 공백만 바뀐 입력으로는 다시 요청하지 않는다.
  const query = debounced.trim();
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (query === "") return;
    let ignore = false;
    search(query).then(
      (items) => {
        // 디바운스해도 응답 순서는 뒤바뀔 수 있다. 떠난 검색어의 응답은 버린다.
        if (!ignore) setResult({ query, items });
      },
      () => {
        if (!ignore) setResult({ query, items: null });
      }
    );
    return () => {
      ignore = true;
    };
  }, [query]);

  // 결과를 검색어와 함께 두어, 새 검색어의 응답이 오기 전에는 이전 결과를 보여 주지 않는다.
  const current = result !== null && result.query === query ? result : null;
  const waiting = text !== debounced || current === null;

  return (
    <div>
      <input
        aria-label="검색어"
        placeholder="검색어"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <p data-testid="debounced">{debounced}</p>
      {/* 결과 건수를 스크린 리더에 알린다. 글자마다가 아니라 결과가 바뀔 때만 읽힌다. */}
      <p role="status">
        {query === ""
          ? ""
          : waiting
            ? "검색 중..."
            : current.items === null
              ? "검색에 실패했습니다"
              : current.items.length + "건"}
      </p>
      {!waiting && current.items !== null && (
        <ul>
          {current.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
`;

const scalable = `import { useEffect, useMemo, useRef, useState } from "react";

type Debounced<A extends unknown[]> = ((...args: A) => void) & { cancel: () => void; flush: () => void };

// 값이 아니라 호출을 디바운스한다. 저장, 리사이즈처럼 이벤트 단위로 미루고 싶을 때 쓴다.
export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delay: number
): Debounced<A> {
  // 렌더마다 바뀌는 콜백은 ref 로 최신 것을 읽는다. 타이머는 다시 걸지 않는다.
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<A | null>(null);

  const debounced = useMemo(() => {
    const cancel = () => {
      clearTimeout(timer.current);
      pending.current = null;
    };
    // 기다리던 호출을 지금 바로 실행한다. Enter 로 검색하기 같은 데 쓴다.
    const flush = () => {
      clearTimeout(timer.current);
      const args = pending.current;
      pending.current = null;
      if (args !== null) latest.current(...args);
    };
    const run = ((...args: A) => {
      pending.current = args;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    }) as Debounced<A>;
    run.cancel = cancel;
    run.flush = flush;
    return run;
  }, [delay]);

  // 언마운트나 delay 변경 때 기다리던 호출을 버린다. 사라진 화면에 setState 하지 않는다.
  useEffect(() => debounced.cancel, [debounced]);
  return debounced;
}

export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  // T 가 함수여도 업데이터로 해석되지 않게 감싼다.
  const update = useDebouncedCallback((next: T) => setDebounced(() => next), delay);

  useEffect(() => {
    update(value);
  }, [value, update]);

  return debounced;
}

export default function App() {
  const [text, setText] = useState("");
  const [debounced, setDebounced] = useState("");
  const commit = useDebouncedCallback((next: string) => setDebounced(next), 300);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // Enter 를 누르면 300ms 를 기다리지 않고 바로 반영한다.
        commit.flush();
      }}
    >
      <input
        aria-label="검색어"
        placeholder="검색어"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          commit(e.target.value);
        }}
      />
      <p data-testid="debounced">{debounced}</p>
    </form>
  );
}
`;

export const useDebounce: Problem = {
  id: "use-debounce",
  title: "useDebounce 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "값이 잠잠해진 뒤에만 바뀌는 디바운스 훅을 만들고 검색 입력에 붙인다.",
  requirements: [
    "useDebounce(value, delay) 를 export 한다. 처음에는 value 를 그대로 돌려준다.",
    "value 가 바뀐 뒤 delay 밀리초 동안 더 바뀌지 않으면 그때 새 값을 돌려준다.",
    "delay 안에 value 가 또 바뀌면 기다리는 시간이 처음부터 다시 시작된다.",
    'App 에는 입력창(placeholder "검색어")이 있고, 입력값을 300ms 디바운스한 결과를 data-testid="debounced" 요소에 보여 준다.',
  ],
  reference: {
    label: "MDN: Debounce",
    url: "https://developer.mozilla.org/en-US/docs/Glossary/Debounce",
  },
  starter: `import { useState } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  return value;
}

export default function App() {
  const [text, setText] = useState("");
  const debounced = useDebounce(text, 300);

  return (
    <div>
      <input placeholder="검색어" value={text} onChange={(e) => setText(e.target.value)} />
      <p data-testid="debounced">{debounced}</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App, { useDebounce } from "./App";

function Probe({ value }: { value: string }) {
  return <span data-testid="probe">{useDebounce(value, 200)}</span>;
}

const probe = () => screen.getByTestId("probe").textContent;
const wait = (ms: number) => act(() => advanceTimers(ms));

test("처음에는 받은 값을 그대로 돌려준다", () => {
  useFakeTimers();
  render(<Probe value="a" />);
  expect(probe()).toBe("a");
});

test("delay 가 지나기 전에는 이전 값을 돌려준다", () => {
  useFakeTimers();
  const { rerender } = render(<Probe value="a" />);
  rerender(<Probe value="b" />);
  wait(199);
  expect(probe()).toBe("a");
});

test("delay 가 지나면 새 값을 돌려준다", () => {
  useFakeTimers();
  const { rerender } = render(<Probe value="a" />);
  rerender(<Probe value="b" />);
  wait(200);
  expect(probe()).toBe("b");
});

test("delay 안에 값이 또 바뀌면 처음부터 다시 기다린다", () => {
  useFakeTimers();
  const { rerender } = render(<Probe value="a" />);
  rerender(<Probe value="b" />);
  wait(150);
  rerender(<Probe value="c" />);
  wait(150);
  expect(probe()).toBe("a");
  wait(50);
  expect(probe()).toBe("c");
});

test("App 은 입력값을 300ms 뒤에 보여 준다", () => {
  useFakeTimers();
  render(<App />);
  const input = screen.getByPlaceholderText("검색어");
  fireEvent.change(input, { target: { value: "re" } });
  wait(200);
  fireEvent.change(input, { target: { value: "react" } });
  wait(200);
  expect(screen.getByTestId("debounced").textContent).toBe("");
  wait(100);
  expect(screen.getByTestId("debounced").textContent).toBe("react");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 훅과 화면을 모두 통과시켜야 할 때. 디바운스 훅의 표준 형태라 실무에서도 이대로 쓴다.",
      points: [
        "value 가 바뀔 때마다 이펙트가 타이머를 새로 걸고, 정리 함수가 이전 타이머를 지운다. 이것만으로 '다시 바뀌면 처음부터 기다리기'가 된다.",
        "처음 값은 useState 초기값으로 바로 돌려준다. 첫 렌더부터 delay 만큼 빈 값을 보여 주지 않는다.",
        "delay 도 deps 에 넣었다. delay 가 바뀌면 새 delay 로 다시 기다린다.",
        "디바운스한 값으로 검색하는 부분은 뺐다. 면접에서는 '디바운스해도 응답 순서는 뒤바뀔 수 있어서, 요청하는 쪽에 ignore 플래그가 따로 필요하다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "디바운스한 값으로 실제 검색 요청을 보내는 데까지 보여 줘야 할 때, 또는 '응답이 늦게 오면요?'라는 질문이 나올 때.",
      points: [
        "훅은 그대로 두고, 디바운스한 검색어로 요청하는 이펙트에 ignore 플래그를 둔다. 디바운스는 요청 수를 줄일 뿐 응답 순서는 보장하지 않는다.",
        "결과를 검색어와 함께 저장하고, 렌더할 때 현재 검색어와 다르면 쓰지 않는다. 새 검색어의 응답이 오기 전에 이전 결과가 보이지 않는다.",
        "입력값과 디바운스 값이 다르면 '검색 중...'으로 본다. 상태를 따로 두지 않고 두 값에서 계산한다.",
        "검색어는 trim 해서 공백만 바뀐 입력으로 다시 요청하지 않는다. 빈 검색어는 요청하지 않는다.",
        "결과 건수를 role=\"status\" 로 알린다. 입력창에는 placeholder 말고 aria-label 로 이름을 준다. placeholder 는 입력하면 사라져서 이름 역할을 못 한다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "값 하나가 아니라 호출을 미뤄야 할 때(자동 저장, 리사이즈 처리), 또는 Enter 를 누르면 기다리지 않고 바로 실행하는 것처럼 미룬 호출을 직접 다뤄야 할 때.",
      points: [
        "useDebouncedCallback 이 호출 자체를 미루고 cancel, flush 를 함께 돌려준다. useDebounce 는 그 위에 얹은 얇은 래퍼다.",
        "콜백은 ref 로 최신 것을 읽고 타이머는 delay 가 바뀔 때만 새로 만든다. 렌더마다 디바운스 함수가 새로 생겨 타이머가 끊기는 일이 없다.",
        "언마운트 때 기다리던 호출을 cancel 한다. 사라진 화면에서 저장이나 setState 가 뒤늦게 실행되지 않는다.",
        "지금 과한 이유: 요구사항은 값 하나를 디바운스하는 것이라 ref 세 개와 useMemo 가 늘린 코드만큼 얻는 게 없다.",
        "+ 로 바뀌는 조건: flush, cancel, maxWait(계속 입력해도 일정 시간마다 한 번은 실행)가 필요해질 때. 그 단계면 use-debounce 나 lodash.debounce 처럼 검증된 구현을 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "useDeferredValue 로 디바운스를 대신할 수 없나요?",
      answer:
        "목적이 다르다. useDeferredValue 는 시간을 기다리지 않는다. 급한 렌더(입력창)를 먼저 끝내고 느린 렌더를 뒤로 미룰 뿐이라, 기기가 빠르면 거의 바로 새 값이 된다. 큰 목록을 클라이언트에서 거르는 것처럼 렌더가 무거운 문제라면 useDeferredValue 가 맞다. 요청 수를 줄이는 게 목적이라면 글자마다 값이 바뀔 수 있어서 디바운스를 써야 한다.",
    },
    {
      question: "디바운스와 스로틀은 언제 무엇을 쓰나요?",
      answer:
        "디바운스는 입력이 멈춘 뒤 한 번 실행한다. 검색어 자동완성, 자동 저장, 폼 검증처럼 '마지막 값'만 중요할 때 쓴다. 스로틀은 이벤트가 계속 오는 동안 일정 간격마다 한 번씩 실행한다. 스크롤 위치, 드래그, 리사이즈처럼 중간 값도 화면에 반영해야 할 때 쓴다. 스크롤에 디바운스를 걸면 스크롤하는 동안 아무것도 바뀌지 않는다.",
    },
    {
      question: "이펙트 정리 함수에서 clearTimeout 을 빼면 어떻게 되나요?",
      answer:
        "디바운스가 아니라 '지연'이 된다. 글자마다 건 타이머가 모두 살아 있다가 각자 delay 뒤에 차례로 실행되어 r, re, rea... 가 순서대로 반영된다. 그 값으로 요청을 보내면 글자 수만큼 요청이 나간다. 언마운트 뒤에도 타이머가 남아 사라진 컴포넌트에 setState 한다.",
    },
    {
      question: "value 로 { query, page } 같은 객체를 넘기면 어떻게 되나요?",
      answer:
        "deps 는 Object.is 로 비교해서, 렌더마다 새로 만든 객체는 매번 바뀐 값이다. 부모가 렌더될 때마다 타이머가 처음부터 다시 시작된다. 게다가 delay 뒤 setDebounced 가 컴포넌트를 다시 렌더하면 새 객체가 또 만들어져서 delay 마다 렌더가 끝없이 반복된다. 원시 값을 따로 넘기거나, useMemo 로 객체를 고정하거나, JSON 문자열 같은 key 를 디바운스한다.",
    },
    {
      question: "lodash 의 debounce 를 useCallback 으로 감싸 쓰면 안 되나요?",
      answer:
        "useCallback(debounce(fn, 300), []) 는 흔한 실수다. 인자인 debounce(...) 가 렌더마다 새로 실행되고(버려질 뿐), 첫 렌더의 fn 을 계속 쓰므로 그 안에서 읽는 state 가 처음 값에 묶인다. 언마운트 때 cancel 도 직접 해야 한다. 쓰려면 useMemo 로 한 번만 만들고, 최신 콜백은 ref 로 읽고, 정리 때 cancel 한다. 확장 대비 답안이 그 구조다. 값 하나를 미루는 거라면 useDebounce 처럼 상태로 다루는 편이 이런 함정이 없다.",
    },
  ],
};
