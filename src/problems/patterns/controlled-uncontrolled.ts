import type { Problem } from "../types";

const quick = `import { useState } from "react";

type CounterProps = {
  value?: number;
  defaultValue?: number;
  onChange?: (next: number) => void;
};

export function Counter({ value, defaultValue = 0, onChange }: CounterProps) {
  // Used only when uncontrolled. Read once at mount, like <input defaultValue>.
  const [inner, setInner] = useState(defaultValue);
  // undefined, not falsy: value={0} is still controlled.
  const isControlled = value !== undefined;
  const count = isControlled ? value : inner;

  function change(next: number) {
    // Controlled: only ask the parent. Uncontrolled: update itself and still report.
    if (!isControlled) setInner(next);
    onChange?.(next);
  }

  return (
    <div>
      <button type="button" onClick={() => change(count - 1)}>
        빼기
      </button>
      <span role="status">{count}</span>
      <button type="button" onClick={() => change(count + 1)}>
        더하기
      </button>
    </div>
  );
}

export default function App() {
  const [quantity, setQuantity] = useState(1);

  return (
    <div>
      <h2>비제어</h2>
      <Counter defaultValue={3} />
      <h2>제어</h2>
      {/* The parent can veto a change: it never lets the value go below 0. */}
      <Counter value={quantity} onChange={(next) => setQuantity(Math.max(0, next))} />
      <p>{"부모가 가진 값: " + quantity}</p>
    </div>
  );
}
`;

const practical = `import { useEffect, useRef, useState } from "react";

// The same split as native inputs, pulled out so every component can reuse it.
function useControllableState<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : inner;

  // Switching modes after mount is a bug in the parent; React warns about it for native inputs too.
  const wasControlled = useRef(isControlled);
  useEffect(() => {
    if (wasControlled.current !== isControlled) {
      console.warn(
        "컴포넌트가 " + (isControlled ? "비제어에서 제어로" : "제어에서 비제어로") +
          " 바뀌었다. 마운트된 동안에는 한쪽으로 유지해야 한다."
      );
    }
  }, [isControlled]);

  function setValue(next: T) {
    if (Object.is(next, current)) return;
    if (!isControlled) setInner(next);
    // Called here, not inside a state updater: updaters must stay pure.
    onChange?.(next);
  }

  return [current, setValue] as const;
}

type CounterProps = {
  value?: number;
  defaultValue?: number;
  onChange?: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
};

export function Counter({
  value,
  defaultValue = 0,
  onChange,
  min = -Infinity,
  max = Infinity,
  label = "수량",
}: CounterProps) {
  const [count, setCount] = useControllableState(value, defaultValue, onChange);

  return (
    <div role="group" aria-label={label}>
      <button type="button" disabled={count <= min} onClick={() => setCount(Math.max(min, count - 1))}>
        빼기
      </button>
      <span role="status">{count}</span>
      <button type="button" disabled={count >= max} onClick={() => setCount(Math.min(max, count + 1))}>
        더하기
      </button>
    </div>
  );
}

export default function App() {
  const [quantity, setQuantity] = useState(1);

  return (
    <div>
      <h2>비제어</h2>
      <Counter label="인원" defaultValue={3} min={1} />
      <h2>제어</h2>
      <Counter label="수량" value={quantity} onChange={setQuantity} min={0} max={10} />
      <p>{"부모가 가진 값: " + quantity}</p>
    </div>
  );
}
`;

export const controlledUncontrolled: Problem = {
  id: "pattern-controlled-uncontrolled",
  title: "제어/비제어 겸용 컴포넌트",
  category: "디자인 패턴",
  minutes: 20,
  summary: "input 처럼 value 로도, defaultValue 로도 쓸 수 있는 Counter 를 만든다.",
  requirements: [
    "Counter 를 named export 로 만든다. props 는 value?: number, defaultValue?: number, onChange?: (next: number) => void 다.",
    'Counter 는 "빼기", "더하기" 버튼과, 현재 값을 숫자로만 보여 주는 role="status" 요소를 그린다.',
    "value 를 넘기지 않으면 비제어다. defaultValue(없으면 0)로 시작해 스스로 값을 바꾼다. 마운트 뒤에 바뀐 defaultValue 는 무시한다.",
    "value 를 넘기면 제어다. 화면에는 항상 value 를 보여 주고, 부모가 value 를 바꾸지 않으면 버튼을 눌러도 숫자는 그대로다. value={0} 도 제어다.",
    "두 모드 모두 버튼을 누르면 onChange 를 다음 값(현재 값 ±1)으로 한 번 부른다.",
    "App 은 비제어 Counter 와 제어 Counter 를 하나씩 보여 준다.",
  ],
  reference: {
    label: "react.dev: 제어 컴포넌트와 비제어 컴포넌트",
    url: "https://react.dev/learn/sharing-state-between-components#controlled-and-uncontrolled-components",
  },
  starter: `type CounterProps = {
  value?: number;
  defaultValue?: number;
  onChange?: (next: number) => void;
};

export function Counter(props: CounterProps) {
  return (
    <div>
      <button type="button">빼기</button>
      <span role="status">0</span>
      <button type="button">더하기</button>
    </div>
  );
}

export default function App() {
  return <Counter />;
}
`,
  tests: `import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect, fn } from "./lcp";
import App, { Counter } from "./App";

const count = () => screen.getByRole("status").textContent;
const plus = () => fireEvent.click(screen.getByRole("button", { name: "더하기" }));
const minus = () => fireEvent.click(screen.getByRole("button", { name: "빼기" }));

test("props 가 없으면 0 에서 시작해 스스로 값을 바꾼다", () => {
  render(<Counter />);
  expect(count()).toBe("0");
  plus();
  plus();
  minus();
  expect(count()).toBe("1");
});

test("defaultValue 로 시작값을 정하고, onChange 로 다음 값을 알린다", () => {
  const onChange = fn();
  render(<Counter defaultValue={5} onChange={onChange} />);
  expect(count()).toBe("5");
  plus();
  expect(count()).toBe("6");
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith(6);
});

test("마운트 뒤에 바뀐 defaultValue 는 무시한다", () => {
  const { rerender } = render(<Counter defaultValue={5} />);
  plus();
  rerender(<Counter defaultValue={100} />);
  expect(count()).toBe("6");
});

test("value 를 넘기면 부모 값만 보여 주고, 부모가 무시하면 바뀌지 않는다", () => {
  const onChange = fn();
  const { rerender } = render(<Counter value={10} onChange={onChange} />);
  expect(count()).toBe("10");
  plus();
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith(11);
  expect(count()).toBe("10");
  rerender(<Counter value={7} onChange={onChange} />);
  expect(count()).toBe("7");
});

test("value={0} 도 제어 모드다", () => {
  const onChange = fn();
  render(<Counter value={0} onChange={onChange} />);
  minus();
  expect(onChange).toHaveBeenCalledWith(-1);
  expect(count()).toBe("0");
});

test("부모가 onChange 에서 값을 바꾸면 그 값을 따른다", () => {
  function Parent() {
    const [n, setN] = useState(3);
    return (
      <div>
        <Counter value={n} onChange={setN} />
        <p>{"부모: " + n}</p>
      </div>
    );
  }
  render(<Parent />);
  plus();
  plus();
  expect(count()).toBe("5");
  expect(screen.getByText("부모: 5")).toBeTruthy();
});

test("부모가 값을 거르면 거른 값을 보여 준다", () => {
  function Parent() {
    const [n, setN] = useState(1);
    return <Counter value={n} onChange={(next) => setN(Math.max(0, next))} />;
  }
  render(<Parent />);
  minus();
  minus();
  minus();
  expect(count()).toBe("0");
  plus();
  expect(count()).toBe("1");
});

test("App 에 Counter 가 두 개 이상 있다", () => {
  render(<App />);
  expect(screen.getAllByRole("status").length >= 2).toBe(true);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 두 모드를 정확히 나누는 것이 목표일 때. 판정 한 줄과 change 함수 하나로 끝낸다.",
      points: [
        "제어 여부는 value !== undefined 로 정한다. value || ... 로 쓰면 value={0} 이 비제어로 떨어진다.",
        "보여 줄 값은 렌더 중에 isControlled ? value : inner 로 고른다. 부모 value 를 state 에 복사하지 않으므로 둘이 어긋날 일이 없다.",
        "제어일 때는 setInner 를 부르지 않고 onChange 만 부른다. 부모가 거절하면 숫자는 그대로다.",
        "defaultValue 는 useState 초깃값으로만 쓴다. 마운트 뒤에 바뀌어도 무시하는 것이 input 의 defaultValue 와 같은 동작이다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "같은 겸용 패턴이 토글, 탭, 셀렉트 등 여러 컴포넌트에 필요하거나 디자인 시스템에 넣을 때.",
      points: [
        "판정과 갱신을 useControllableState 훅으로 뺀다. Radix 같은 라이브러리도 같은 이름의 훅으로 이 일을 한다.",
        "마운트 뒤에 제어와 비제어가 바뀌면 개발 중에 경고한다. 대부분 부모가 undefined 를 잠깐 넘긴 버그다.",
        "값이 그대로면 onChange 를 부르지 않는다. min/max 에 걸린 클릭이 부모에 쓸모없는 알림을 보내지 않는다.",
        "min/max 에 닿으면 버튼을 disabled 로 만들고, role=\"group\" 과 aria-label 로 어떤 카운터인지 알린다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "제어 컴포넌트와 비제어 컴포넌트는 각각 언제 쓰나요?",
      answer:
        "부모가 값을 읽거나 막거나 다른 곳과 맞춰야 하면 제어로 쓴다. 서버에 저장하고 실패하면 되돌리는 경우, 장바구니 합계처럼 다른 UI 가 그 값을 쓰는 경우, URL 과 동기화하는 경우다. 값이 그 컴포넌트 안에서만 의미 있고 마지막 결과만 필요하면 비제어가 코드가 짧고 부모가 다시 렌더되지 않는다. 둘 다 지원하면 쓰는 쪽이 상황에 맞게 고를 수 있다.",
    },
    {
      question: "value 가 처음에는 undefined 였다가 나중에 숫자가 들어오면 어떻게 되나요?",
      answer:
        "이 구현은 그 순간부터 제어로 동작한다. 그동안 내부 state 에 쌓인 값은 버려지고 부모 값으로 바뀐다. 의도한 게 아니라면 버그라서, React 도 input 에서 같은 일이 생기면 'changing an uncontrolled input to be controlled' 경고를 낸다. 실무 품질 답안처럼 마운트 때의 모드를 기억해 두고 바뀌면 경고하거나, 부모가 처음부터 ?? 0 처럼 값을 채워 넘기게 한다.",
    },
    {
      question: "defaultValue 를 바꿨는데 화면이 안 바뀐다는 버그 리포트가 오면?",
      answer:
        "의도된 동작이다. defaultValue 는 처음 한 번만 읽는 시작값이고 input 도 똑같다. 부모가 바뀐 값을 계속 반영하고 싶다면 제어로 써야 한다. 값만 처음부터 다시 시작하고 싶으면 key 를 바꿔서 컴포넌트를 새로 마운트한다. 예를 들어 다른 상품으로 바뀔 때 key={productId} 를 주면 새 defaultValue 로 시작한다. useEffect 로 defaultValue 를 state 에 복사하는 방법은 렌더가 한 번 더 일어나고 사용자가 바꾼 값을 덮어쓰므로 피한다.",
    },
    {
      question: "onChange 를 setInner(prev => { onChange(prev + 1); return prev + 1; }) 처럼 업데이터 안에서 부르면 안 되나요?",
      answer:
        "안 된다. 업데이터 함수는 순수해야 하고, StrictMode 개발 모드에서는 React 가 업데이터를 두 번 호출해서 onChange 도 두 번 불린다. 제어 모드에서는 setInner 를 아예 부르지 않으므로 onChange 가 불리지 않는 문제도 생긴다. 다음 값은 이벤트 핸들러에서 현재 값으로 계산하고, setState 와 onChange 를 핸들러에서 각각 부른다.",
    },
    {
      question: "그냥 state 를 항상 부모로 끌어올리면(prop drilling) 되지, 왜 겸용으로 만드나요?",
      answer:
        "화면 하나에서만 쓰는 컴포넌트라면 끌어올리는 게 더 단순하고 맞다. 겸용은 여러 화면에서 쓰는 공용 컴포넌트를 위한 것이다. 대부분의 사용처는 값을 신경 쓰지 않아 defaultValue 만 넘기고, 일부만 value 로 통제한다. 항상 제어로만 만들면 모든 사용처가 useState 를 한 줄씩 써야 하고, 항상 비제어로만 만들면 통제가 필요한 화면이 ref 나 key 같은 우회로를 찾게 된다.",
    },
  ],
};
