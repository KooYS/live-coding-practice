import type { Problem } from "../types";

export const useLocalStorageProblem: Problem = {
  id: "use-local-storage",
  title: "useLocalStorage 훅",
  category: "커스텀 훅",
  minutes: 15,
  summary: "useState 처럼 쓰되 값을 localStorage 에 JSON 으로 저장하고 다른 탭의 변경도 따라가는 훅을 만든다.",
  requirements: [
    "useLocalStorage(key, initial) 을 named export 한다. 반환값은 useState 처럼 [value, setValue] 다.",
    "localStorage 에 key 가 있으면 JSON.parse 한 값으로 시작하고, 없거나 JSON 이 깨져 있으면 initial 로 시작한다.",
    "setValue 로 바꾼 값은 JSON.stringify 해서 localStorage 의 key 에 저장한다.",
    "setValue 는 useState 처럼 함수(이전 값 → 새 값)도 받는다.",
    'window 에 "storage" 이벤트(다른 탭에서 바꿈)가 오고 event.key 가 같으면 event.newValue 를 JSON.parse 해서 값을 바꾼다. 다른 key 는 무시한다.',
  ],
  starter: `import { useState } from "react";

export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  return [value, setValue] as const;
}

export default function App() {
  const [name, setName] = useLocalStorage("name", "");
  return <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" />;
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect } from "./lcp";
import { useLocalStorage } from "./App";

const KEY = "lcp-count";

// 브라우저에서는 아무 일도 하지 않는다. localStorage 가 전역에 없는 테스트 환경을 위한 것이다.
if (!(globalThis as any).localStorage) {
  Object.defineProperty(globalThis, "localStorage", { value: window.localStorage, configurable: true });
}

function Probe() {
  const [count, setCount] = useLocalStorage(KEY, 0);
  return (
    <div>
      <p data-testid="probe">{String(count)}</p>
      <button onClick={() => setCount(10)}>10</button>
      <button onClick={() => setCount((c) => c + 1)}>더하기</button>
      <button
        onClick={() => {
          setCount((c) => c + 1);
          setCount((c) => c + 1);
        }}
      >
        두 번 더하기
      </button>
    </div>
  );
}

const probe = () => screen.getByTestId("probe").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("저장된 값이 없으면 initial 로 시작한다", () => {
  localStorage.clear();
  render(<Probe />);
  expect(probe()).toBe("0");
});

test("저장된 값을 JSON.parse 해서 시작한다", () => {
  localStorage.clear();
  localStorage.setItem(KEY, "7");
  render(<Probe />);
  expect(probe()).toBe("7");
  click("더하기");
  // 문자열 "7" 이었다면 "71" 이 된다.
  expect(probe()).toBe("8");
});

test("JSON 이 깨져 있으면 initial 로 시작한다", () => {
  localStorage.clear();
  localStorage.setItem(KEY, "{oops");
  render(<Probe />);
  expect(probe()).toBe("0");
});

test("바꾼 값을 JSON 으로 저장한다", () => {
  localStorage.clear();
  render(<Probe />);
  click("10");
  expect(probe()).toBe("10");
  expect(localStorage.getItem(KEY)).toBe("10");
});

test("함수 업데이트를 지원한다", () => {
  localStorage.clear();
  render(<Probe />);
  click("두 번 더하기");
  expect(probe()).toBe("2");
  expect(localStorage.getItem(KEY)).toBe("2");
});

test("같은 key 의 storage 이벤트가 오면 값을 바꾸고, 다른 key 는 무시한다", () => {
  localStorage.clear();
  render(<Probe />);
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: "other", newValue: "99" }));
  });
  expect(probe()).toBe("0");
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: KEY, newValue: "42" }));
  });
  expect(probe()).toBe("42");
});
`,
  solution: `import { useEffect, useState } from "react";

function parse<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => parse(localStorage.getItem(key), initial));

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  // storage 이벤트는 다른 탭에서 값을 바꿨을 때 온다.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) setValue((prev) => parse(event.newValue, prev));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  return [value, setValue] as const;
}

export default function App() {
  const [name, setName] = useLocalStorage("name", "");
  return <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" />;
}
`,
};
