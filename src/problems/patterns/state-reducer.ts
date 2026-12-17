import type { Problem } from "../types";

const quick = `import { useReducer, useState } from "react";

export const actionTypes = { toggle: "toggle", reset: "reset" } as const;

export type ToggleState = { on: boolean };
export type ToggleAction =
  | { type: typeof actionTypes.toggle }
  | { type: typeof actionTypes.reset; initialState: ToggleState };

export function toggleReducer(state: ToggleState, action: ToggleAction): ToggleState {
  switch (action.type) {
    case actionTypes.toggle:
      return { on: !state.on };
    case actionTypes.reset:
      return action.initialState;
  }
}

type UseToggleOptions = {
  initialOn?: boolean;
  reducer?: (state: ToggleState, action: ToggleAction) => ToggleState;
};

export function useToggle({ initialOn = false, reducer = toggleReducer }: UseToggleOptions = {}) {
  // Captured once, so reset goes back to the first value even if initialOn changes later.
  const [initialState] = useState<ToggleState>({ on: initialOn });
  // useReducer runs queued actions with the reducer from the current render,
  // so a reducer that changes between renders is picked up.
  const [state, dispatch] = useReducer(reducer, initialState);

  return {
    on: state.on,
    toggle: () => dispatch({ type: actionTypes.toggle }),
    reset: () => dispatch({ type: actionTypes.reset, initialState }),
  };
}

// Once on, it stays on until reset. Everything else is left to the default.
function lockOnReducer(state: ToggleState, action: ToggleAction): ToggleState {
  if (action.type === actionTypes.toggle && state.on) return state;
  return toggleReducer(state, action);
}

export default function App() {
  const { on, toggle, reset } = useToggle({ reducer: lockOnReducer });
  return (
    <div>
      <button type="button" aria-pressed={on} onClick={toggle}>
        {on ? "켜짐" : "꺼짐"}
      </button>
      {on && <p>초기화해야 끌 수 있어요</p>}
      <button type="button" onClick={reset}>
        초기화
      </button>
    </div>
  );
}
`;

const practical = `import { useReducer, useState } from "react";

export const actionTypes = { toggle: "toggle", reset: "reset" } as const;

export type ToggleState = { on: boolean };
export type ToggleAction =
  | { type: typeof actionTypes.toggle }
  | { type: typeof actionTypes.reset; initialState: ToggleState };
export type ToggleReducer = (state: ToggleState, action: ToggleAction) => ToggleState;

export function toggleReducer(state: ToggleState, action: ToggleAction): ToggleState {
  switch (action.type) {
    case actionTypes.toggle:
      return { on: !state.on };
    case actionTypes.reset:
      return action.initialState;
    default: {
      // Adding an action without handling it here becomes a type error.
      const unhandled: never = action;
      throw new Error("Unhandled toggle action: " + JSON.stringify(unhandled));
    }
  }
}

type UseToggleOptions = {
  initialOn?: boolean;
  /** Override transitions without forking. Call toggleReducer for the cases you do not change. */
  reducer?: ToggleReducer;
};

export function useToggle({ initialOn = false, reducer = toggleReducer }: UseToggleOptions = {}) {
  const [initialState] = useState<ToggleState>({ on: initialOn });
  const [state, dispatch] = useReducer(reducer, initialState);

  // dispatch never changes identity, so these do not need useCallback.
  const toggle = () => dispatch({ type: actionTypes.toggle });
  const reset = () => dispatch({ type: actionTypes.reset, initialState });

  return {
    on: state.on,
    toggle,
    reset,
    // Prop getter so the button gets aria-pressed and type without the caller remembering them.
    getTogglerProps: () => ({ type: "button" as const, "aria-pressed": state.on, onClick: toggle }),
  };
}

// The reducer reads only (state, action): no closure over component state,
// so it gives the same answer no matter which render processes the action.
const lockOnReducer: ToggleReducer = (state, action) => {
  if (action.type === actionTypes.toggle && state.on) return state;
  return toggleReducer(state, action);
};

export default function App() {
  const { on, reset, getTogglerProps } = useToggle({ reducer: lockOnReducer });
  return (
    <div>
      <button {...getTogglerProps()}>{on ? "켜짐" : "꺼짐"}</button>
      {on && <p>초기화해야 끌 수 있어요</p>}
      <button type="button" onClick={reset}>
        초기화
      </button>
    </div>
  );
}
`;

const scalable = `import { useState } from "react";

export const actionTypes = { toggle: "toggle", reset: "reset" } as const;

export type ToggleState = { on: boolean };
export type ToggleAction =
  | { type: typeof actionTypes.toggle }
  | { type: typeof actionTypes.reset; initialState: ToggleState };
export type ToggleReducer = (state: ToggleState, action: ToggleAction) => ToggleState;

export function toggleReducer(state: ToggleState, action: ToggleAction): ToggleState {
  switch (action.type) {
    case actionTypes.toggle:
      return { on: !state.on };
    case actionTypes.reset:
      return action.initialState;
  }
}

type UseToggleOptions = {
  initialOn?: boolean;
  reducer?: ToggleReducer;
  /** Control prop: when set, the parent owns on and the hook only proposes changes. */
  on?: boolean;
  onChange?: (state: ToggleState, action: ToggleAction) => void;
};

// State reducer + control props, the pair downshift offers.
export function useToggle({ initialOn = false, reducer = toggleReducer, on: controlledOn, onChange }: UseToggleOptions = {}) {
  const [initialState] = useState<ToggleState>({ on: initialOn });
  const [inner, setInner] = useState(initialState);
  const isControlled = controlledOn !== undefined;
  const state: ToggleState = isControlled ? { on: controlledOn } : inner;

  // Runs in the event handler, not in a state updater: onChange is a side effect.
  // Trade-off: two dispatches in one event both see this render's state.
  function dispatch(action: ToggleAction) {
    const next = reducer(state, action);
    if (!isControlled) setInner(next);
    onChange?.(next, action);
  }

  return {
    on: state.on,
    toggle: () => dispatch({ type: actionTypes.toggle }),
    reset: () => dispatch({ type: actionTypes.reset, initialState }),
  };
}

function lockOnReducer(state: ToggleState, action: ToggleAction): ToggleState {
  if (action.type === actionTypes.toggle && state.on) return state;
  return toggleReducer(state, action);
}

export default function App() {
  const { on, toggle, reset } = useToggle({ reducer: lockOnReducer });
  return (
    <div>
      <button type="button" aria-pressed={on} onClick={toggle}>
        {on ? "켜짐" : "꺼짐"}
      </button>
      {on && <p>초기화해야 끌 수 있어요</p>}
      <button type="button" onClick={reset}>
        초기화
      </button>
    </div>
  );
}
`;

export const stateReducer: Problem = {
  id: "pattern-state-reducer",
  title: "state reducer 패턴",
  category: "디자인 패턴",
  minutes: 25,
  summary: "useToggle 의 상태 전이를 reducer 로 바꿔 끼울 수 있게 해서, 쓰는 쪽이 훅을 고치지 않고 동작을 바꾸게 한다.",
  requirements: [
    'actionTypes 를 export 한다. 값은 { toggle: "toggle", reset: "reset" } 이다. 타입 ToggleState({ on: boolean })와 ToggleAction 도 export 한다.',
    "toggleReducer(state, action) 을 export 한다. toggle 액션이면 on 을 뒤집은 새 객체를, reset 액션이면 action.initialState 를 돌려준다. 받은 state 는 바꾸지 않는다.",
    "useToggle({ initialOn?, reducer? }) 를 export 한다. 인자 없이도 부를 수 있다. initialOn 의 기본값은 false, reducer 의 기본값은 toggleReducer 다. 반환값은 { on, toggle, reset } 이다.",
    "toggle() 은 { type: actionTypes.toggle } 을, reset() 은 { type: actionTypes.reset, initialState } 를 reducer 에 보낸다. initialState 는 처음 렌더의 { on: initialOn } 이다. 다음 상태는 항상 reducer 의 반환값이다.",
    "reducer 로 넘기는 함수가 렌더마다 바뀌면, 그 뒤의 동작은 바뀐 reducer 를 쓴다.",
    'App(default export) 은 useToggle 과 커스텀 reducer 로 토글 버튼을 그린다. 버튼 글자는 "켜짐"/"꺼짐", aria-pressed 는 상태와 같다. 한 번 켜지면 눌러도 꺼지지 않고 "초기화해야 끌 수 있어요" 를 보여 준다. "초기화" 버튼을 누르면 꺼짐으로 돌아간다.',
  ],
  reference: {
    label: "Kent C. Dodds: The State Reducer Pattern with React Hooks",
    url: "https://kentcdodds.com/blog/the-state-reducer-pattern-with-react-hooks",
  },
  starter: `import { useState } from "react";

export const actionTypes = { toggle: "toggle", reset: "reset" } as const;

export type ToggleState = { on: boolean };
export type ToggleAction =
  | { type: typeof actionTypes.toggle }
  | { type: typeof actionTypes.reset; initialState: ToggleState };

export function toggleReducer(state: ToggleState, action: ToggleAction): ToggleState {
  // TODO
  return state;
}

type UseToggleOptions = {
  initialOn?: boolean;
  reducer?: (state: ToggleState, action: ToggleAction) => ToggleState;
};

export function useToggle({ initialOn = false }: UseToggleOptions = {}) {
  // TODO: route every change through the reducer.
  const [on] = useState(initialOn);
  return { on, toggle: () => {}, reset: () => {} };
}

export default function App() {
  const { on, toggle, reset } = useToggle();
  return (
    <div>
      <button type="button" aria-pressed={on} onClick={toggle}>
        {on ? "켜짐" : "꺼짐"}
      </button>
      <button type="button" onClick={reset}>
        초기화
      </button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { test, expect, fn } from "./lcp";
import App, { useToggle, toggleReducer, actionTypes } from "./App";
import type { ToggleState, ToggleAction } from "./App";

type Reducer = (state: ToggleState, action: ToggleAction) => ToggleState;

function Basic({ initialOn, reducer }: { initialOn?: boolean; reducer?: Reducer }) {
  const { on, toggle, reset } = useToggle({ initialOn, reducer });
  return (
    <div>
      <button onClick={toggle}>토글</button>
      <button onClick={reset}>리셋</button>
      <output>{on ? "on" : "off"}</output>
    </div>
  );
}

function NoOptions() {
  const { on, toggle } = useToggle();
  return <button onClick={toggle}>{on ? "on" : "off"}</button>;
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const shown = () => screen.getByRole("status").textContent;

test("actionTypes 와 순수한 toggleReducer 를 내보낸다", () => {
  expect(actionTypes).toEqual({ toggle: "toggle", reset: "reset" });
  const off = { on: false };
  expect(toggleReducer(off, { type: actionTypes.toggle })).toEqual({ on: true });
  expect(off).toEqual({ on: false });
  expect(toggleReducer({ on: true }, { type: actionTypes.reset, initialState: off })).toEqual({ on: false });
});

test("옵션 없이 쓰면 누를 때마다 바뀐다", () => {
  render(<NoOptions />);
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("button").textContent).toBe("on");
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("button").textContent).toBe("off");
});

test("initialOn 으로 시작하고 reset 은 그 값으로 돌아간다", () => {
  render(<Basic initialOn />);
  expect(shown()).toBe("on");
  click("토글");
  expect(shown()).toBe("off");
  click("리셋");
  expect(shown()).toBe("on");
});

test("커스텀 reducer 는 현재 state 와 정해진 모양의 action 을 받는다", () => {
  const reducer = fn((state: ToggleState, action: ToggleAction) => toggleReducer(state, action));
  render(<Basic reducer={reducer} />);
  click("토글");
  expect(reducer).toHaveBeenCalledWith({ on: false }, { type: "toggle" });
  click("리셋");
  expect(reducer).toHaveBeenCalledWith({ on: true }, { type: "reset", initialState: { on: false } });
  expect(shown()).toBe("off");
});

// Overrides one case, delegates the rest to the default.
const neverOff: Reducer = (state, action) => {
  if (action.type === actionTypes.toggle && state.on) return state;
  return toggleReducer(state, action);
};

test("기본 reducer 에 나머지를 맡기는 커스텀 reducer 로 끄기를 막는다", () => {
  render(<Basic reducer={neverOff} />);
  click("토글");
  expect(shown()).toBe("on");
  click("토글");
  expect(shown()).toBe("on");
  click("리셋");
  expect(shown()).toBe("off");
  click("토글");
  expect(shown()).toBe("on");
});

function Lockable() {
  const [locked, setLocked] = useState(false);
  const reducer: Reducer = (state, action) =>
    locked && action.type === actionTypes.toggle ? state : toggleReducer(state, action);
  const { on, toggle } = useToggle({ reducer });
  return (
    <div>
      <label>
        <input type="checkbox" checked={locked} onChange={(e) => setLocked(e.target.checked)} />
        잠금
      </label>
      <button onClick={toggle}>토글</button>
      <output>{on ? "on" : "off"}</output>
    </div>
  );
}

test("reducer 가 바뀌면 그 뒤 동작은 새 reducer 를 쓴다", () => {
  render(<Lockable />);
  click("토글");
  expect(shown()).toBe("on");
  fireEvent.click(screen.getByLabelText("잠금"));
  click("토글");
  expect(shown()).toBe("on");
  fireEvent.click(screen.getByLabelText("잠금"));
  click("토글");
  expect(shown()).toBe("off");
});

test("App: 한 번 켜면 초기화 전까지 꺼지지 않는다", () => {
  render(<App />);
  const toggle = () => screen.getByRole("button", { name: /켜짐|꺼짐/ });
  expect(toggle().textContent).toBe("꺼짐");
  expect(toggle().getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(toggle());
  expect(toggle().textContent).toBe("켜짐");
  expect(toggle().getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(toggle());
  expect(toggle().textContent).toBe("켜짐");
  expect(screen.getByText("초기화해야 끌 수 있어요")).toBeTruthy();
  click("초기화");
  expect(toggle().textContent).toBe("꺼짐");
  expect(screen.queryByText("초기화해야 끌 수 있어요")).toBeNull();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 reducer 주입과 기본 reducer 위임을 보여 줘야 할 때. useReducer 에 넘기기만 하면 된다.",
      points: [
        "상태 변경은 전부 dispatch 를 거친다. toggle 과 reset 은 action 만 만들고, 다음 상태는 reducer 가 정한다. 그래서 reducer 하나만 바꾸면 모든 전이를 가로챌 수 있다.",
        "기본값을 toggleReducer 로 두고 export 한다. 커스텀 reducer 는 바꾸고 싶은 경우만 처리하고 나머지는 toggleReducer 에 넘긴다. 복사해서 고치면 라이브러리가 새 action 을 추가할 때 따라가지 못한다.",
        "initialState 는 useState 로 한 번만 잡는다. initialOn 이 나중에 바뀌어도 reset 이 돌아갈 값은 처음 값이다.",
        "useReducer 는 큐에 쌓인 action 을 그 렌더의 reducer 로 처리한다. 그래서 렌더마다 새로 만든 reducer 를 넘겨도 최신 것이 쓰인다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "여러 팀이 쓰는 훅일 때. 타입으로 빠진 action 을 막고, 버튼 연결도 훅이 챙긴다.",
      points: [
        "toggleReducer 의 default 에서 never 로 검사한다. action 을 추가하고 처리를 빼먹으면 컴파일 에러가 난다.",
        "ToggleReducer 타입을 export 한다. 쓰는 쪽이 const r: ToggleReducer = (state, action) => ... 로 매개변수 타입을 다시 적지 않는다.",
        "getTogglerProps 로 type, aria-pressed, onClick 을 한 번에 준다. reducer 로 동작을, prop getter 로 마크업 연결을 맡긴다.",
        "App 의 reducer 는 (state, action) 만 읽는다. 컴포넌트 state 를 클로저로 읽으면 같은 이벤트에서 바꾼 값이 먼저 반영되는 함정이 있다(꼬리 질문 참고).",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "부모가 상태를 직접 가져야 하는 화면이 생길 때. 서버 저장, 다른 컨트롤과 동기화 등.",
      points: [
        "control props 를 함께 받는다. on 을 넘기면 부모가 값을 가지고, 훅은 reducer 로 계산한 다음 값을 onChange 로 알리기만 한다. downshift 가 stateReducer 와 controlled props 를 같이 주는 구조와 같다.",
        "reducer 를 이벤트 핸들러 안에서 직접 부른다. onChange 는 부수 효과라 useReducer 의 reducer 안에서 부를 수 없다.",
        "대가: 한 이벤트에서 dispatch 를 두 번 하면 둘 다 같은 렌더의 state 를 본다. useReducer 는 큐로 처리해서 이 문제가 없다.",
        "지금 과한 이유: 상태를 밖에서 가져야 하는 화면이 없다. reducer 만으로 요구가 다 풀린다.",
        "+ 로 바뀌는 조건: 토글 값을 서버나 URL, 다른 컴포넌트와 맞춰야 해서 부모가 진짜 값을 가져야 할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "state reducer 와 control props 는 무엇이 다른가요?",
      answer:
        "state reducer 는 상태는 훅이 그대로 가지고, 상태가 바뀌는 순간마다 쓰는 쪽이 결과를 고칠 기회를 준다. control props 는 상태 자체를 부모가 가지고(value 와 onChange), 훅은 바뀌자는 제안만 한다. reducer 쪽이 가볍다. 부모가 state 를 만들 필요가 없고 바꾸고 싶은 전이만 건드린다. control props 는 상태를 다른 곳(URL, 서버, 형제 컴포넌트)과 맞춰야 할 때 필요하다. downshift 는 둘 다 지원한다. stateReducer 와 함께 isOpen, selectedItem 같은 controlled props 와 onIsOpenChange 같은 콜백을 받는다.",
    },
    {
      question: "downshift 의 stateReducer 는 이 구현과 어떻게 다른가요?",
      answer:
        "downshift 훅(useSelect, useCombobox)의 stateReducer 는 (state, actionAndChanges) 를 받는다. actionAndChanges 에는 type 과 함께 기본 동작이 만든 다음 상태 changes 가 들어 있다. 그래서 기본 reducer 를 직접 부르지 않고 changes 를 그대로 돌려주거나 일부만 고친다. 예를 들어 type 이 useCombobox.stateChangeTypes.ItemClick 일 때 { ...changes, isOpen: true } 를 돌려주면 항목을 골라도 메뉴가 닫히지 않는다. 이 문제의 방식(기본 reducer 를 export 하고 위임)과 목적은 같고, 기본 계산을 누가 부르느냐만 다르다.",
    },
    {
      question: "reducer 가 컴포넌트 state(예: 클릭 수)를 클로저로 읽으면 어떻게 되나요?",
      answer:
        "생각보다 한 번 일찍 막힌다. '2번 누르면 더는 안 바뀐다'를 clicks state 와 clicks >= 2 를 읽는 reducer 로 만들고, 클릭 핸들러에서 dispatch 와 setClicks 를 같이 부르면 두 번째 클릭이 이미 막힌다. React 는 useReducer 에 쌓인 action 을 다음 렌더에서 그 렌더의 reducer 로 처리하는데, 그 렌더에는 setClicks 가 이미 반영되어 있기 때문이다. 이 문제의 Lockable 테스트처럼 잠금을 바꾸는 이벤트와 토글 이벤트가 따로면 문제가 없다. 안전하게 하려면 reducer 가 판단에 쓰는 값을 reducer 의 state 에 넣거나, action 에 실어 보낸다.",
    },
    {
      question: "reducer 안에서 onChange 를 부르거나 로그를 보내면 안 되는 이유는?",
      answer:
        "reducer 는 순수해야 한다. React 는 StrictMode 개발 모드에서 reducer 를 두 번 불러 순수하지 않은 코드를 드러내고, 렌더를 버렸다가 다시 할 때도 reducer 를 다시 부를 수 있다. 그 안에서 부수 효과를 내면 두 번 실행된다. 알림이 필요하면 확장 대비 답처럼 이벤트 핸들러에서 다음 상태를 계산하고 거기서 onChange 를 부른다.",
    },
    {
      question: "이 패턴은 언제 과한가요?",
      answer:
        "쓰는 곳이 한 팀, 한 코드베이스면 훅을 직접 고치는 게 낫다. state reducer 는 쓰는 쪽이 코드를 고칠 수 없는 라이브러리(npm 패키지, 사내 디자인 시스템)에서 '포크하지 않고 동작을 바꾸는' 문제를 푸는 패턴이다. 그 대가로 action 타입과 상태 모양이 공개 API 가 되어 함부로 바꿀 수 없다. 요구가 '토글 전에 막을지 정하기' 하나뿐이면 onBeforeToggle 같은 콜백 하나가 더 단순하다.",
    },
  ],
};
