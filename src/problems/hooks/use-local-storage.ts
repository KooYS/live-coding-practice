import type { Problem } from "../types";

const quick = `import { useEffect, useState } from "react";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    // JSON 이 깨져 있으면 initial 로 시작한다.
    return fallback;
  }
}

export function useLocalStorage<T>(key: string, initial: T) {
  // 지연 초기화: localStorage 는 첫 렌더에 한 번만 읽는다.
  const [value, setValue] = useState<T>(() => read(key, initial));

  // 저장은 값이 바뀐 뒤 이펙트에서 한다. setValue 를 그대로 돌려줄 수 있어
  // 함수 업데이트와 연속 호출을 useState 가 처리해 준다.
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  // storage 이벤트는 다른 탭에서 값을 바꿨을 때 온다.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      try {
        setValue(event.newValue === null ? initial : (JSON.parse(event.newValue) as T));
      } catch {
        // 깨진 값이 오면 지금 값을 유지한다.
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, initial]);

  return [value, setValue] as const;
}

export default function App() {
  const [name, setName] = useLocalStorage("name", "");
  return <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" />;
}
`;

const practical = `import { useCallback, useEffect, useState } from "react";

function parse<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// 서버 렌더링에는 localStorage 가 없다.
const read = <T,>(key: string, fallback: T) =>
  typeof window === "undefined" ? fallback : parse(localStorage.getItem(key), fallback);

export function useLocalStorage<T>(key: string, initial: T) {
  // 값을 그 값의 key 와 함께 둔다. key 가 바뀌면 렌더 중에 새 key 를 읽는다.
  // (값만 두면 옛 key 의 값이 새 key 에 저장되어 새 key 의 데이터를 덮어쓴다.)
  const [stored, setStored] = useState(() => ({ key, value: read(key, initial) }));
  if (stored.key !== key) setStored({ key, value: read(key, initial) });

  useEffect(() => {
    try {
      localStorage.setItem(stored.key, JSON.stringify(stored.value));
    } catch {
      // 저장 공간이 가득 찼거나 막혀 있으면 메모리 값만 유지한다.
    }
  }, [stored]);

  const setValue = useCallback((next: T | ((prev: T) => T)) => {
    setStored((prev) => ({
      key: prev.key,
      value: typeof next === "function" ? (next as (prev: T) => T)(prev.value) : next,
    }));
  }, []);

  // storage 이벤트는 다른 탭에서 값을 바꿨을 때 온다.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      // sessionStorage 의 변경도 같은 storage 이벤트로 온다.
      if (event.storageArea !== null && event.storageArea !== localStorage) return;
      // 다른 탭에서 지우면 newValue 가 null 이므로 initial 로 돌아간다.
      setStored({ key, value: parse(event.newValue, initial) });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, initial]);

  return [stored.value, setValue] as const;
}

export default function App() {
  const [name, setName] = useLocalStorage("name", "");
  return <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" />;
}
`;

const scalable = `import { useCallback, useMemo, useSyncExternalStore } from "react";

function parse<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// key 마다 구독자를 둔다. storage 이벤트는 다른 탭에만 오므로, 같은 탭의 컴포넌트끼리는
// 여기서 직접 알려야 함께 바뀐다.
const listeners = new Map<string, Set<() => void>>();
// localStorage 와 어긋날 수 있는 최신 원문: 저장에 실패한 값, storage 이벤트로 받은 값.
// 구독자가 없어지면 지워서, 다음 마운트는 localStorage 를 새로 읽는다.
const latest = new Map<string, string | null>();

function readRaw(key: string): string | null {
  if (latest.has(key)) return latest.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    // 저장소 접근 자체가 막힌 환경이면 값이 없는 것으로 본다.
    return null;
  }
}

function notify(key: string) {
  listeners.get(key)?.forEach((listener) => listener());
}

function writeRaw(key: string, raw: string) {
  if (listeners.has(key)) latest.set(key, raw);
  try {
    localStorage.setItem(key, raw);
  } catch {
    // 가득 찼거나 막혀 있으면 이 탭에서만 latest 의 값으로 유지한다.
  }
  notify(key);
}

function onStorage(event: StorageEvent) {
  // sessionStorage 의 변경도 같은 storage 이벤트로 온다.
  if (event.storageArea !== null && event.storageArea !== localStorage) return;
  if (event.key === null) {
    // 다른 탭에서 clear() 했다. 모든 key 를 localStorage 에서 다시 읽는다.
    latest.clear();
    listeners.forEach((_, key) => notify(key));
    return;
  }
  if (!listeners.has(event.key)) return;
  latest.set(event.key, event.newValue);
  notify(event.key);
}

function subscribe(key: string, listener: () => void) {
  // window 리스너는 구독자가 하나라도 있을 때만 하나 둔다.
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  const set = listeners.get(key) ?? new Set<() => void>();
  set.add(listener);
  listeners.set(key, set);
  return () => {
    set.delete(listener);
    if (set.size > 0) return;
    listeners.delete(key);
    latest.delete(key);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useLocalStorage<T>(key: string, initial: T) {
  const subscribeKey = useCallback((listener: () => void) => subscribe(key, listener), [key]);
  // 스냅샷은 문자열 원문이라 값이 같으면 같다고 비교되어 불필요한 렌더가 없다.
  const raw = useSyncExternalStore(
    subscribeKey,
    () => readRaw(key),
    // 서버와 하이드레이션 첫 렌더는 initial 로 그리고, 그 뒤 저장된 값으로 다시 그린다.
    () => null
  );
  // initial 이 객체라면 컴포넌트 밖 상수로 넘겨야 이 메모와 setValue 가 유지된다.
  const value = useMemo(() => parse(raw, initial), [raw, initial]);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      // 렌더 시점 값이 아니라 저장소의 최신 값으로 계산해서, 연달아 불러도 앞의 결과가 반영된다.
      const prev = parse(readRaw(key), initial);
      const nextValue = typeof next === "function" ? (next as (prev: T) => T)(prev) : next;
      writeRaw(key, JSON.stringify(nextValue));
    },
    [key, initial]
  );

  return [value, setValue] as const;
}

export default function App() {
  const [name, setName] = useLocalStorage("name", "");
  return <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" />;
}
`;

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
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 요구사항을 모두 통과시켜야 할 때. useState 에 읽기, 저장, 이벤트 구독만 붙인 가장 짧은 답이다.",
      points: [
        "localStorage 는 useState 의 지연 초기화에서 한 번만 읽는다. 매 렌더 읽으면 동기 I/O 와 JSON.parse 가 렌더마다 돈다.",
        "저장은 [key, value] 이펙트에서 한다. setValue 를 그대로 돌려주므로 함수 업데이트와 연속 호출은 useState 가 처리한다.",
        "storage 리스너는 이펙트 정리에서 떼어 낸다. 언마운트 후에도 남으면 사라진 컴포넌트에 setState 하려는 누수가 된다.",
        "key 가 바뀌는 경우, 서버 렌더링, 저장 공간 부족은 뺐다. 면접에서는 'key 가 바뀌면 옛 값이 새 key 에 저장되고, SSR 에서는 localStorage 가 없어 터진다'고 말로 짚는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 'key 가 바뀌면요?', 'Next.js 에서 쓰면요?'라는 질문이 나올 때.",
      points: [
        "값을 그 값의 key 와 함께 state 에 둔다. key 가 바뀌면 렌더 중에 새 key 를 읽어서, 옛 key 의 값이 새 key 의 데이터를 덮어쓰지 않는다.",
        "setItem 을 try/catch 로 감싼다. 저장 공간이 가득 차거나 사파리 사생활 보호 모드처럼 막혀 있으면 예외가 나는데, 그때는 메모리 값만 유지한다.",
        "typeof window 로 서버 렌더링에서 터지지 않게 한다. 다만 서버는 initial, 클라이언트는 저장된 값으로 첫 렌더를 해서 하이드레이션 불일치는 남는다.",
        "storage 이벤트의 storageArea 를 확인한다. sessionStorage 변경도 같은 이벤트로 와서, key 이름이 같으면 엉뚱한 값을 받는다.",
        "다른 탭에서 지우면 newValue 가 null 이라 initial 로 돌아간다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "Next.js 처럼 서버 렌더링을 하거나, 같은 탭의 여러 컴포넌트(헤더의 테마 토글과 설정 화면 등)가 같은 key 를 읽어 함께 바뀌어야 할 때.",
      points: [
        "localStorage 를 외부 store 로 보고 useSyncExternalStore 로 구독한다. React 가 렌더 도중 값이 바뀌어 화면이 찢어지는 일을 막아 준다.",
        "getServerSnapshot 이 null 을 돌려줘서 서버와 하이드레이션 첫 렌더는 initial, 그 뒤 저장된 값으로 다시 그린다. 하이드레이션 불일치가 없다.",
        "key 마다 구독자를 두고 setValue 가 직접 알린다. storage 이벤트는 다른 탭에만 오기 때문에, 이것이 없으면 같은 탭의 두 컴포넌트가 어긋난다.",
        "지금 과한 이유: 컴포넌트 하나가 key 하나를 쓰는 요구사항에 모듈 store, 구독 관리, 메모가 들어가 코드가 세 배가 된다.",
        "+ 로 바뀌는 조건: SSR 환경이거나 같은 key 를 두 곳 이상에서 읽을 때. 이런 저장 값이 많아지면 Zustand 의 persist 미들웨어나 Jotai 의 atomWithStorage 처럼 이미 검증된 구현을 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "저장을 useEffect 에서 하지 않고 setValue 안에서 바로 하면 안 되나요?",
      answer:
        "setValue 가 setState 업데이터 안에서 setItem 을 하면 업데이터가 순수하지 않게 되고, StrictMode 개발 모드에서는 두 번 실행된다. 업데이터 밖에서 하려면 연달아 부를 때의 최신 값을 직접 알아야 한다. 이펙트로 하면 둘 다 신경 쓸 필요가 없고, 대가는 커밋 뒤에 저장된다는 점과 마운트 때 initial 도 한 번 저장된다는 점이다. 확장 대비 답안은 반대로 저장소가 원본이라 setValue 가 저장소의 최신 값으로 계산해 바로 쓴다.",
    },
    {
      question: "같은 탭에서 두 컴포넌트가 같은 key 를 쓰면 서로 동기화되나요?",
      answer:
        "시간 안에, 실무 품질 답안에서는 안 된다. storage 이벤트는 값을 바꾼 탭이 아닌 다른 탭에만 오기 때문에, 한 컴포넌트가 저장해도 같은 탭의 다른 컴포넌트는 모른다. 확장 대비 답안처럼 key 별 구독자 목록을 두고 저장할 때 직접 알리거나, 값을 Context 하나에 올려 공유한다.",
    },
    {
      question: "Next.js 에서 이 훅을 쓰면 어떤 문제가 생기나요?",
      answer:
        "서버에는 localStorage 가 없어서 첫 렌더에 읽으면 ReferenceError 로 터진다. typeof window 로 막아도 서버는 initial, 클라이언트 첫 렌더는 저장된 값을 그려서 하이드레이션 불일치 경고가 난다. 해결은 첫 렌더를 서버와 같게 initial 로 그리고 마운트 뒤 저장된 값으로 바꾸는 것이고, useSyncExternalStore 의 getServerSnapshot 이 그 일을 해 준다. 그래도 값이 바뀌며 한 번 깜빡이므로, 테마처럼 깜빡임이 거슬리는 값은 쿠키에 두고 서버에서 읽는다.",
    },
    {
      question: "key 가 바뀌면 어떻게 되나요?",
      answer:
        "시간 안에 답안은 useState 초기값을 다시 읽지 않아서 옛 key 의 값이 그대로 남고, 저장 이펙트가 그 값을 새 key 에 써서 새 key 의 데이터를 덮어쓴다. 실무 품질 답안은 값을 key 와 함께 저장하고 렌더 중에 key 가 다르면 새 key 를 읽는다. 사용하는 쪽에서 컴포넌트에 key prop 을 줘서 새로 마운트하게 하는 방법도 있지만, 훅을 쓰는 사람이 알아야 하는 규칙이 되어 버린다.",
    },
    {
      question: "JSON 으로 저장하면 잃는 것은 없나요?",
      answer:
        "있다. Date 는 문자열로, Map 과 Set 은 빈 객체로, undefined 는 빠진 채 저장되어 다시 읽으면 타입이 달라진다. 이런 값이 필요하면 serialize/deserialize 함수를 옵션으로 받는다. 또 저장 형식이 바뀌면 예전 값을 읽다가 화면이 깨지므로, 실무에서는 버전을 같이 저장하거나 zod 같은 스키마로 검증하고 실패하면 initial 로 돌아간다.",
    },
  ],
};
