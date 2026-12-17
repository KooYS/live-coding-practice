import type { Problem } from "../types";

const quick = `import { useCallback, useEffect, useRef, useState } from "react";

type Toast = { id: number; text: string };

// 토스트마다 자기 타이머를 가지므로 다른 토스트가 바뀌어도 시간이 다시 시작되지 않는다.
function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  useEffect(() => {
    const id = setTimeout(() => onClose(toast.id), 3000);
    return () => clearTimeout(id);
  }, [toast.id, onClose]);

  return (
    <li>
      <span>{toast.text}</span>
      <button onClick={() => onClose(toast.id)}>닫기</button>
    </li>
  );
}

export default function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // 번호는 화면에 그리지 않으니 ref 로 센다. 지운 번호를 다시 쓰지 않는다.
  const nextId = useRef(1);

  function add() {
    const id = nextId.current++;
    // 4번째가 들어오면 앞에서 잘라 최대 3개를 유지한다.
    setToasts((list) => [...list, { id, text: "알림 " + id }].slice(-3));
  }

  // useCallback 으로 고정해야 add 할 때마다 모든 ToastItem 의 타이머가 다시 시작되지 않는다.
  const remove = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  return (
    <div>
      <button onClick={add}>알림 추가</button>
      <ul>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={remove} />
        ))}
      </ul>
    </div>
  );
}
`;

const practical = `import { useCallback, useEffect, useRef, useState } from "react";

type Toast = { id: number; text: string };

const DURATION = 3000;
const MAX = 3;

function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  // 마우스를 올리거나 키보드로 닫기 버튼에 가 있는 동안은 사라지지 않는다.
  // 3초는 읽기에 짧을 수 있다(WCAG 2.2.1 시간 조절).
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  // 남은 시간이다. 렌더에는 쓰지 않으므로 state 가 아니라 ref 에 두고 이펙트에서만 읽고 쓴다.
  const remaining = useRef(DURATION);

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const id = setTimeout(() => onClose(toast.id), remaining.current);
    return () => {
      clearTimeout(id);
      // 멈출 때 흐른 시간만큼 빼 두고, 다시 시작하면 남은 시간만 기다린다.
      remaining.current -= Date.now() - startedAt;
    };
  }, [paused, toast.id, onClose]);

  return (
    <li
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <span>{toast.text}</span>
      <button onClick={() => onClose(toast.id)}>닫기</button>
    </li>
  );
}

export default function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  function add() {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, text: "알림 " + id }].slice(-MAX));
  }

  const remove = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  return (
    <div>
      <button onClick={add}>알림 추가</button>
      {/* 목록은 비어 있어도 처음부터 둔다. 라이브 영역은 미리 있어야 새로 붙은 내용을 읽어 준다. */}
      <ul aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={remove} />
        ))}
      </ul>
    </div>
  );
}
`;

const scalable = `import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Toast = { id: number; text: string; duration: number };
type ToastApi = {
  show: (text: string, options?: { duration?: number }) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

// 어느 컴포넌트에서든 useToast().show("저장했습니다") 로 띄운다.
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (api === null) throw new Error("useToast 는 ToastProvider 안에서만 쓸 수 있다");
  return api;
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  useEffect(() => {
    const id = setTimeout(() => onClose(toast.id), toast.duration);
    return () => clearTimeout(id);
  }, [toast.id, toast.duration, onClose]);

  return (
    <li>
      <span>{toast.text}</span>
      <button onClick={() => onClose(toast.id)}>닫기</button>
    </li>
  );
}

export function ToastProvider({ children, max = 3 }: { children: ReactNode; max?: number }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (text: string, { duration = 3000 }: { duration?: number } = {}) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, text, duration }].slice(-max));
      return id;
    },
    [max]
  );

  // 값이 렌더마다 바뀌면 useToast 를 쓰는 모든 컴포넌트가 다시 렌더된다.
  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ul aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={dismiss} />
        ))}
      </ul>
    </ToastContext.Provider>
  );
}

function AddButton() {
  const toast = useToast();
  const count = useRef(0);
  return <button onClick={() => toast.show("알림 " + ++count.current)}>알림 추가</button>;
}

export default function App() {
  return (
    <div>
      <ToastProvider>
        <AddButton />
      </ToastProvider>
    </div>
  );
}
`;

export const toast: Problem = {
  id: "toast",
  title: "토스트 알림",
  category: "이펙트와 비동기",
  minutes: 20,
  summary: "3초 뒤 저절로 사라지고, 최대 3개까지만 보이며, 직접 닫을 수도 있는 토스트를 만든다.",
  requirements: [
    '"알림 추가" 버튼을 누를 때마다 토스트가 하나 추가된다. 문구는 "알림 1", "알림 2" … 처럼 1부터 늘어나고 다시 쓰지 않는다.',
    "토스트는 각각 li 이고, 문구는 li 안의 span 에 넣는다. 새 토스트가 아래에 붙는다.",
    "각 토스트는 자기가 생긴 때로부터 3초 뒤에 사라진다. 다른 토스트를 추가하거나 닫아도 남은 시간이 바뀌지 않는다.",
    "한 번에 최대 3개만 보인다. 4번째가 추가되면 가장 오래된 것이 사라진다.",
    '각 토스트에는 "닫기" 버튼이 있고, 누르면 그 토스트만 바로 사라진다.',
  ],
  starter: `import { useState } from "react";

type Toast = { id: number; text: string };

export default function App() {
  const [toasts] = useState<Toast[]>([]);

  return (
    <div>
      <button>알림 추가</button>
      <ul>
        {toasts.map((toast) => (
          <li key={toast.id}>
            <span>{toast.text}</span>
            <button>닫기</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const add = () => fireEvent.click(screen.getByRole("button", { name: "알림 추가" }));
const wait = (ms: number) => act(() => advanceTimers(ms));
const texts = () =>
  screen.queryAllByRole("listitem").map((li) => (li.querySelector("span") as HTMLElement).textContent);
const close = (index: number) => fireEvent.click(screen.getAllByRole("button", { name: "닫기" })[index]);

test("알림 추가를 누르면 번호가 붙은 토스트가 생긴다", () => {
  useFakeTimers();
  render(<App />);
  add();
  add();
  expect(texts()).toEqual(["알림 1", "알림 2"]);
});

test("3초 뒤에 사라진다", () => {
  useFakeTimers();
  render(<App />);
  add();
  wait(2999);
  expect(texts()).toEqual(["알림 1"]);
  wait(1);
  expect(texts()).toEqual([]);
});

test("토스트마다 자기 시간에 사라진다", () => {
  useFakeTimers();
  render(<App />);
  add();
  wait(1000);
  add();
  wait(2000);
  expect(texts()).toEqual(["알림 2"]);
  wait(999);
  expect(texts()).toEqual(["알림 2"]);
  wait(1);
  expect(texts()).toEqual([]);
});

test("최대 3개까지만 보이고 오래된 것부터 밀려난다", () => {
  useFakeTimers();
  render(<App />);
  add();
  add();
  add();
  add();
  expect(texts()).toEqual(["알림 2", "알림 3", "알림 4"]);
});

test("닫기를 누르면 그 토스트만 사라진다", () => {
  useFakeTimers();
  render(<App />);
  add();
  add();
  add();
  close(1);
  expect(texts()).toEqual(["알림 1", "알림 3"]);
  add();
  expect(texts()).toEqual(["알림 1", "알림 3", "알림 4"]);
});

test("다른 토스트를 닫아도 남은 시간은 그대로다", () => {
  useFakeTimers();
  render(<App />);
  add();
  wait(2000);
  add();
  close(1);
  wait(1000);
  expect(texts()).toEqual([]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 자동 사라짐, 최대 3개, 닫기를 모두 통과시켜야 할 때.",
      points: [
        "타이머를 ToastItem 이 하나씩 가진다. 토스트가 생길 때 걸리고, 닫히거나 밀려나 언마운트될 때 정리된다. 타이머의 수명이 토스트의 수명과 같다.",
        "remove 를 useCallback 으로 고정한다. 그러지 않으면 add 로 App 이 렌더될 때마다 onClose 가 바뀌어 모든 토스트의 타이머가 3초부터 다시 시작된다.",
        "최대 3개는 추가할 때 slice(-3) 로 지킨다. 밀려난 토스트는 언마운트되면서 타이머도 함께 지워진다.",
        "key 는 id 다. index 를 쓰면 앞의 토스트가 사라질 때 뒤의 토스트들이 다른 컴포넌트에 붙어서 타이머가 엉킨다.",
        "뺀 것: 스크린 리더 안내와 마우스를 올렸을 때 멈추기. 면접에서는 'aria-live 영역에 넣고, 호버나 포커스 중에는 타이머를 멈춘다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제 서비스에 넣을 토스트라 스크린 리더 사용자와 읽는 속도가 느린 사용자까지 챙겨야 할 때.",
      points: [
        "목록에 aria-live=\"polite\" 를 준다. 새 토스트가 붙으면 스크린 리더가 하던 말을 끝낸 뒤 읽는다. 오류처럼 급한 것만 role=\"alert\" 를 쓴다.",
        "라이브 영역(ul)은 비어 있어도 처음부터 그려 둔다. 내용과 함께 새로 생긴 영역은 읽히지 않는 스크린 리더가 많다.",
        "마우스를 올리거나 키보드 포커스가 들어가 있으면 타이머를 멈추고, 떠나면 남은 시간만 기다린다. 닫기 버튼으로 가는 사이 토스트가 사라지지 않는다.",
        "남은 시간은 렌더에 쓰지 않으므로 ref 에 둔다. 이펙트 정리에서 흐른 시간을 빼고 다음 이펙트가 그 값으로 타이머를 건다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "저장 완료, 네트워크 오류처럼 앱 곳곳에서 토스트를 띄워야 해서 App 에만 상태를 둘 수 없을 때.",
      points: [
        "ToastProvider 가 목록과 렌더를 맡고, 어느 컴포넌트든 useToast().show(...) 로 띄운다. 띄우는 쪽은 상태나 타이머를 몰라도 된다.",
        "show 는 id 를 돌려줘서 나중에 dismiss(id) 로 닫을 수 있다. 토스트마다 duration 을 다르게 줄 수 있다.",
        "context 값은 useMemo 로 고정한다. 토스트가 바뀔 때마다 useToast 를 쓰는 모든 컴포넌트가 다시 렌더되지 않는다.",
        "지금 과한 이유: 버튼과 목록이 한 컴포넌트에 있어서 context, Provider, 훅이 늘린 코드만큼 얻는 게 없다.",
        "+ 로 바뀌는 조건: 여러 화면에서 띄워야 할 때. API 인터셉터처럼 React 밖에서도 띄워야 하면 모듈 store 가 필요해지는데, 그 단계면 sonner 나 react-hot-toast 를 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "add 할 때 App 에서 setTimeout(() => remove(id), 3000) 을 걸면 더 간단하지 않나요?",
      answer:
        "테스트는 통과한다. remove 가 id 로 거르므로 먼저 닫힌 토스트의 타이머가 뒤늦게 와도 해가 없다. 다만 타이머가 토스트와 따로 살아서, App 이 언마운트되어도 남고 밀려난 토스트의 타이머도 끝까지 돈다. 호버 중 멈추기처럼 토스트별로 타이머를 다뤄야 하면 id 별 타이머 Map 을 따로 관리해야 한다. 타이머를 ToastItem 이펙트에 두면 생성과 정리가 컴포넌트 수명에 묶인다.",
    },
    {
      question: "ToastItem 이펙트의 deps 에 onClose 를 넣었는데, 다른 토스트가 바뀔 때 타이머가 다시 시작되지 않나요?",
      answer:
        "onClose 가 렌더마다 바뀌면 그렇게 된다. 그래서 remove 를 useCallback 으로 고정했다. setToasts 는 늘 같은 함수이고 함수형 업데이트만 쓰므로 deps 가 비어도 된다. deps 에서 onClose 를 빼고 주석으로 설명하는 방법도 있지만, 나중에 누가 onClose 안에서 state 를 읽게 바꾸면 오래된 값을 쓰는 버그가 된다.",
    },
    {
      question: "key 로 index 를 쓰면 어떻게 되나요?",
      answer:
        "4번째가 추가되어 첫 토스트가 밀려나면 index 가 하나씩 당겨진다. React 는 index 0 의 컴포넌트를 그대로 두고 props 만 '알림 2'로 바꾸며, 마지막 컴포넌트를 언마운트한다. 이펙트 deps 의 toast.id 가 바뀌어 남은 토스트들의 타이머가 모두 3초부터 다시 시작된다. 그래서 '자기 시간에 사라진다'가 깨진다.",
    },
    {
      question: "토스트에 role=\"alert\" 를 주면 안 되나요?",
      answer:
        "alert 는 assertive 라서 스크린 리더가 하던 말을 끊고 바로 읽는다. '저장했습니다' 같은 알림마다 끊으면 사용하기 어렵다. 일반 알림은 polite 라이브 영역에 넣고, 실패처럼 바로 알아야 하는 것만 alert 로 한다. 또 사용자가 무언가 해야 하는 토스트(실행 취소 버튼 등)는 3초 만에 사라지면 키보드 사용자가 닿지 못하므로 자동으로 닫지 않거나 시간을 늘린다.",
    },
  ],
};
