import type { Quiz } from "./types";

const AFTER = "StrictMode 가 아닌 환경입니다. 화면이 처음 나타난 뒤, ";
const WRITE = " 그때부터 콘솔에 찍히는 줄을 차례로 쓰세요.";

export const react: Quiz[] = [
  {
    id: "react-batching",
    title: "한 번의 클릭, 두 번의 setState",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"증가" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log("render " + a + " " + b);

  function handleClick() {
    setA(a + 1);
    setB(b + 1);
    console.log("click " + a + " " + b);
  }

  return <button onClick={handleClick}>증가</button>;
}`,
    output: ["click 0 0", "render 1 1"],
    react: { clicks: ["증가"] },
    explanation: [
      "setState 는 값을 곧바로 바꾸지 않고 다음 렌더링을 예약합니다. 핸들러 안의 a 와 b 는 끝까지 0 입니다.",
      "React 는 이벤트 핸들러가 끝날 때까지 기다렸다가 여러 setState 를 한 번에 처리합니다. 그래서 render 1 0 같은 중간 상태 없이 한 번만 렌더링합니다.",
    ],
    reference: {
      label: "React: Queueing a Series of State Updates",
      url: "https://react.dev/learn/queueing-a-series-of-state-updates",
    },
  },
  {
    id: "react-update-queue",
    title: "값을 넘기는 setState 와 함수를 넘기는 setState",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"계산" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function App() {
  const [n, setN] = useState(0);
  console.log("render " + n);

  function handleClick() {
    setN(n + 1);
    setN((value) => value + 1);
    setN(n + 5);
    setN((value) => value * 2);
  }

  return <button onClick={handleClick}>계산</button>;
}`,
    output: ["render 10"],
    react: { clicks: ["계산"] },
    explanation: [
      "React 는 네 개의 갱신을 차례로 줄 세운 뒤 다음 렌더링에서 순서대로 계산합니다.",
      "n 은 이 렌더링에서 0 입니다. 값을 넘기면 이전 결과를 버리고 그 값으로 바꾸고, 함수를 넘기면 바로 앞 결과를 받아 계산합니다.",
      "0 → 1(n + 1) → 2(함수) → 5(n + 5 로 덮어씀) → 10(함수) 이 됩니다.",
    ],
    reference: {
      label: "React: Queueing a Series of State Updates",
      url: "https://react.dev/learn/queueing-a-series-of-state-updates",
    },
  },
  {
    id: "react-mutation-bailout",
    title: "객체 state 를 직접 고치면",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"직접 수정" 을 누르고 이어서 "새 객체" 를 눌렀습니다.' + WRITE,
    code: `function App() {
  const [user, setUser] = useState({ name: "A" });
  console.log("render " + user.name);

  function mutate() {
    user.name = "B";
    setUser(user);
  }

  function replace() {
    setUser({ ...user, name: "C" });
  }

  return (
    <div>
      <button onClick={mutate}>직접 수정</button>
      <button onClick={replace}>새 객체</button>
    </div>
  );
}`,
    output: ["render C"],
    react: { clicks: ["직접 수정", "새 객체"] },
    explanation: [
      "React 는 이전 state 와 새 state 를 Object.is 로 비교합니다. 같은 객체를 다시 넘기면 내용이 바뀌었어도 바뀌지 않았다고 보고 렌더링을 건너뜁니다.",
      "그래서 직접 수정을 눌렀을 때는 아무것도 찍히지 않습니다. 새 객체를 만들어 넘겨야 렌더링됩니다.",
    ],
    reference: {
      label: "React: Updating Objects in State",
      url: "https://react.dev/learn/updating-objects-in-state",
    },
  },
  {
    id: "react-memo-props",
    title: "부모가 렌더링되면 자식은? (memo)",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"+" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function Child({ label }) {
  console.log("child " + label);
  return null;
}

const MemoChild = memo(Child);

function App() {
  const [count, setCount] = useState(0);
  console.log("app " + count);

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>+</button>
      <Child label="plain" />
      <MemoChild label="memo" />
      <MemoChild label="memo-object" style={{}} />
    </div>
  );
}`,
    output: ["app 1", "child plain", "child memo-object"],
    react: { clicks: ["+"] },
    explanation: [
      "부모가 렌더링되면 자식도 기본적으로 다시 렌더링됩니다. props 가 그대로여도 마찬가지입니다.",
      "memo 로 감싼 컴포넌트는 props 가 이전과 같으면 건너뜁니다. label 이 같은 문자열인 둘째 자식은 건너뜁니다.",
      "셋째 자식은 style={{}} 때문에 렌더링마다 새 객체를 받습니다. 내용이 같아도 다른 객체라서 memo 가 소용없습니다. 객체, 배열, 함수를 props 로 넘길 때 흔한 실수입니다.",
    ],
    reference: { label: "React: memo", url: "https://react.dev/reference/react/memo" },
  },
  {
    id: "react-effect-timing",
    title: "렌더링, useLayoutEffect, useEffect 의 순서",
    category: "React 동작 원리",
    kind: "output",
    question: "StrictMode 가 아닌 환경입니다. 화면이 처음 나타날 때 콘솔에 찍히는 줄을 차례로 쓰세요.",
    code: `function Child() {
  console.log("child render");
  useEffect(() => console.log("child effect"), []);
  return null;
}

function App() {
  console.log("app render");
  useLayoutEffect(() => console.log("app layout"), []);
  useEffect(() => console.log("app effect"), []);
  return <Child />;
}`,
    output: ["app render", "child render", "app layout", "child effect", "app effect"],
    react: { clicks: [] },
    explanation: [
      "렌더링은 부모에서 자식 순서로 진행합니다. 이 단계에서는 컴포넌트 함수를 호출할 뿐 DOM 은 건드리지 않습니다.",
      "DOM 반영 직후, 화면을 그리기 전에 useLayoutEffect 가 실행됩니다. 요소의 크기를 재서 위치를 맞출 때 씁니다.",
      "useEffect 는 그 뒤에 실행되고, 자식의 이펙트가 부모보다 먼저입니다.",
    ],
    reference: {
      label: "React: useLayoutEffect",
      url: "https://react.dev/reference/react/useLayoutEffect",
    },
  },
  {
    id: "react-key-reset",
    title: "key 가 바뀌면 컴포넌트는 새로 만들어진다",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"전환" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function Field({ label }) {
  useEffect(() => {
    console.log("mount " + label);
    return () => console.log("unmount " + label);
  }, []);

  return <input placeholder={label} />;
}

function App() {
  const [tab, setTab] = useState("A");

  return (
    <div>
      <button onClick={() => setTab("B")}>전환</button>
      <Field label={tab} />
      <Field key={tab} label={"keyed " + tab} />
    </div>
  );
}`,
    output: ["unmount keyed A", "mount keyed B"],
    react: { clicks: ["전환"] },
    explanation: [
      "React 는 같은 위치에 같은 종류의 컴포넌트가 있으면 같은 컴포넌트로 보고 state 와 DOM 을 유지합니다. 첫째 Field 는 props 만 바뀌므로 아무것도 찍히지 않고, 입력창에 쓰던 글자도 남습니다.",
      "key 가 바뀌면 다른 컴포넌트로 봅니다. 이전 것을 없애고 새로 만들기 때문에 정리 함수와 이펙트가 실행되고 state 도 초기화됩니다.",
      "사용자가 바뀔 때 폼을 초기화해야 한다면 이펙트로 state 를 지우는 대신 key 를 바꾸면 됩니다.",
    ],
    reference: {
      label: "React: Preserving and Resetting State",
      url: "https://react.dev/learn/preserving-and-resetting-state",
    },
  },
  {
    id: "react-ref-vs-state",
    title: "ref 를 바꾸면 렌더링될까",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"ref 증가" 를 두 번 누르고 "state 증가" 를 한 번 눌렀습니다.' + WRITE,
    code: `function App() {
  const ref = useRef(0);
  const [n, setN] = useState(0);
  console.log("render " + n + " " + ref.current);

  function increaseRef() {
    ref.current += 1;
    console.log("ref " + ref.current);
  }

  return (
    <div>
      <button onClick={increaseRef}>ref 증가</button>
      <button onClick={() => setN(n + 1)}>state 증가</button>
    </div>
  );
}`,
    output: ["ref 1", "ref 2", "render 1 2"],
    react: { clicks: ["ref 증가", "ref 증가", "state 증가"] },
    explanation: [
      "ref.current 는 바꾸는 즉시 값이 바뀌지만, 바꿔도 렌더링은 일어나지 않습니다. 그래서 ref 증가를 눌렀을 때는 render 가 찍히지 않습니다.",
      "ref 의 값은 렌더링이 다시 일어나도 유지됩니다. state 가 바뀌어 렌더링될 때 쌓여 있던 2 가 보입니다.",
      "화면에 보여야 하는 값은 state 로, 타이머 id 나 DOM 요소처럼 화면과 무관한 값은 ref 로 둡니다.",
    ],
    reference: {
      label: "React: Referencing Values with Refs",
      url: "https://react.dev/learn/referencing-values-with-refs",
    },
  },
  {
    id: "react-lazy-initial-state",
    title: "useState 초기값을 계산하는 두 가지 방법",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"증가" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function createInitial(label) {
  console.log("init " + label);
  return 0;
}

function App() {
  const [a] = useState(createInitial("direct"));
  const [b, setB] = useState(() => createInitial("lazy"));
  console.log("render " + b);

  return <button onClick={() => setB(b + 1)}>증가</button>;
}`,
    output: ["init direct", "render 1"],
    react: { clicks: ["증가"] },
    explanation: [
      "useState(createInitial()) 는 렌더링할 때마다 함수를 호출합니다. 결과는 첫 렌더링에서만 쓰이고 그 뒤로는 버려집니다.",
      "useState(() => createInitial()) 처럼 함수를 넘기면 React 가 첫 렌더링에서만 호출합니다.",
      "localStorage 를 읽거나 큰 배열을 만드는 것처럼 초기값 계산이 무거우면 함수로 넘깁니다.",
    ],
    reference: {
      label: "React: useState, avoiding recreating the initial state",
      url: "https://react.dev/reference/react/useState#avoiding-recreating-the-initial-state",
    },
  },
  {
    id: "react-context-rerender",
    title: "Context 값이 바뀌면 누가 다시 렌더링될까",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"dark" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `const Theme = createContext("light");

const Reader = memo(function Reader() {
  const theme = useContext(Theme);
  console.log("reader " + theme);
  return null;
});

const Other = memo(function Other() {
  console.log("other");
  return null;
});

function App() {
  const [theme, setTheme] = useState("light");
  console.log("app");

  return (
    <Theme.Provider value={theme}>
      <button onClick={() => setTheme("dark")}>dark</button>
      <Reader />
      <Other />
    </Theme.Provider>
  );
}`,
    output: ["app", "reader dark"],
    react: { clicks: ["dark"] },
    explanation: [
      "Context 값이 바뀌면 그 Context 를 useContext 로 읽는 컴포넌트는 memo 로 감싸져 있어도 다시 렌더링됩니다.",
      "Other 는 Context 를 읽지 않고 props 도 그대로라서 memo 덕분에 건너뜁니다.",
      "Provider 의 value 로 렌더링마다 새 객체를 넘기면 읽는 쪽이 전부 매번 다시 렌더링됩니다. 값이 객체라면 useMemo 로 고정하거나 Context 를 나눕니다.",
    ],
    reference: { label: "React: useContext", url: "https://react.dev/reference/react/useContext" },
  },
  {
    id: "react-children-prop",
    title: "children 으로 넘긴 컴포넌트",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"+" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function Slow() {
  console.log("slow");
  return null;
}

function Wrapper({ children }) {
  const [n, setN] = useState(0);
  console.log("wrapper " + n);

  return (
    <div>
      <button onClick={() => setN(n + 1)}>+</button>
      {children}
    </div>
  );
}

function App() {
  return (
    <Wrapper>
      <Slow />
    </Wrapper>
  );
}`,
    output: ["wrapper 1"],
    react: { clicks: ["+"] },
    explanation: [
      "<Slow /> 를 만든 것은 Wrapper 가 아니라 App 입니다. Wrapper 가 다시 렌더링되어도 App 은 렌더링되지 않았으므로 children 은 이전과 똑같은 요소입니다.",
      "React 는 이전과 똑같은 요소를 받으면 그 아래를 다시 렌더링하지 않습니다. 그래서 slow 는 찍히지 않습니다.",
      "자주 바뀌는 state 를 가진 컴포넌트를 분리하고 무거운 부분을 children 으로 넘기면 memo 없이도 불필요한 렌더링을 줄일 수 있습니다.",
    ],
    reference: {
      label: "React: Passing Props to a Component",
      url: "https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children",
    },
  },
  {
    id: "react-effect-object-dep",
    title: "의존성 배열에 객체를 넣으면",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"+" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `function App() {
  const [n, setN] = useState(0);
  const options = { size: 10 };
  const size = options.size;
  console.log("render " + n);

  useEffect(() => {
    console.log("effect object");
  }, [options]);

  useEffect(() => {
    console.log("effect primitive");
  }, [size]);

  return <button onClick={() => setN(n + 1)}>+</button>;
}`,
    output: ["render 1", "effect object"],
    react: { clicks: ["+"] },
    explanation: [
      "의존성은 Object.is 로 비교합니다. options 는 렌더링마다 새로 만들어지는 객체라서 내용이 같아도 매번 바뀐 것으로 봅니다.",
      "size 는 숫자 10 이라서 값이 같으면 같은 것으로 봅니다. 그래서 둘째 이펙트는 다시 실행되지 않습니다.",
      "객체를 통째로 의존성에 넣지 말고 필요한 원시 값만 넣거나, 객체를 이펙트 안이나 컴포넌트 밖에서 만듭니다.",
    ],
    reference: {
      label: "React: Removing Effect Dependencies",
      url: "https://react.dev/learn/removing-effect-dependencies",
    },
  },
  {
    id: "react-render-and-commit",
    title: "렌더링은 DOM 을 바꾸는 일이 아니다",
    category: "React 동작 원리",
    kind: "choice",
    question: "React 의 렌더링에 대한 설명으로 틀린 것은 무엇일까요?",
    choices: [
      "렌더링은 컴포넌트 함수를 호출해 화면이 어떤 모습이어야 하는지 계산하는 일이다",
      "컴포넌트가 다시 렌더링되면 그 컴포넌트의 DOM 요소는 모두 새로 만들어진다",
      "렌더링 결과가 이전과 같으면 React 는 DOM 을 건드리지 않는다",
      "렌더링 중에는 state 를 바꾸거나 DOM 을 직접 고치는 일을 하면 안 된다",
    ],
    answer: 1,
    explanation: [
      "React 의 화면 갱신은 요청(trigger), 렌더링(render), 반영(commit) 세 단계입니다. 렌더링은 함수를 호출해 결과를 계산하는 단계이고, 실제 DOM 변경은 반영 단계에서 합니다.",
      "반영 단계에서 React 는 이전 결과와 비교해 달라진 부분만 DOM 에 적용합니다. 다시 렌더링됐다고 DOM 을 새로 만들지는 않습니다. 그래서 입력창의 포커스와 쓰던 글자가 유지됩니다.",
      "렌더링은 같은 입력에 같은 결과를 내는 계산이어야 합니다. 부수 효과는 이벤트 핸들러나 이펙트에서 합니다.",
    ],
    reference: {
      label: "React: Render and Commit",
      url: "https://react.dev/learn/render-and-commit",
    },
  },
  {
    id: "next-client-component-prerender",
    title: 'Next.js: "use client" 컴포넌트는 어디서 실행될까',
    category: "React 동작 원리",
    kind: "choice",
    question:
      'Next.js App Router 에서 파일 맨 위에 "use client" 를 쓴 컴포넌트에 대한 설명으로 맞는 것은 무엇일까요?',
    choices: [
      "브라우저에서만 실행되므로 페이지의 첫 HTML 에는 이 컴포넌트의 내용이 들어 있지 않다",
      "서버 컴포넌트를 import 해서 자식으로 렌더링할 수 있다",
      "첫 요청에서는 서버에서도 렌더링되어 HTML 에 포함되고, 브라우저에서 hydration 을 거쳐 상호작용이 붙는다",
      "useState 는 쓸 수 있지만 props 는 받을 수 없다",
    ],
    answer: 2,
    explanation: [
      '"use client" 는 브라우저에서만 실행한다는 뜻이 아니라, 여기서부터는 브라우저로도 코드를 보낸다는 경계 표시입니다. 클라이언트 컴포넌트도 첫 화면을 위해 서버에서 HTML 로 미리 렌더링됩니다.',
      "그래서 클라이언트 컴포넌트에서 렌더링 중에 window 나 localStorage 를 바로 읽으면 서버에서 오류가 납니다. 이런 값은 이펙트 안에서 읽습니다.",
      "클라이언트 컴포넌트는 서버 컴포넌트를 import 할 수 없습니다. 대신 서버 컴포넌트를 children 같은 props 로 받아 렌더링할 수는 있습니다.",
    ],
    reference: {
      label: "Next.js: Server and Client Components",
      url: "https://nextjs.org/docs/app/getting-started/server-and-client-components",
    },
  },
  {
    id: "react-memo-usecallback",
    title: "memo 와 useCallback 은 함께 써야 효과가 있다",
    category: "React 동작 원리",
    kind: "output",
    question: AFTER + '"+" 버튼을 한 번 눌렀습니다.' + WRITE,
    code: `const Child = memo(function Child({ name, onSelect }) {
  console.log("child " + name);
  return null;
});

function App() {
  const [count, setCount] = useState(0);
  console.log("app " + count);

  const handleSelect = useCallback(() => {}, []);

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>+</button>
      <Child name="inline" onSelect={() => {}} />
      <Child name="callback" onSelect={handleSelect} />
    </div>
  );
}`,
    output: ["app 1", "child inline"],
    react: { clicks: ["+"] },
    explanation: [
      "컴포넌트 안에서 만든 화살표 함수는 렌더링마다 새 함수입니다. memo 는 props 를 Object.is 로 비교하므로 inline 자식은 매번 바뀐 것으로 보고 다시 렌더링됩니다.",
      "useCallback 은 의존성이 바뀌지 않으면 같은 함수를 돌려줍니다. 그래서 callback 자식은 props 가 그대로라 건너뜁니다.",
      "반대로 memo 로 감싸지 않은 자식에게 useCallback 함수를 넘기는 것은 효과가 없습니다. 둘은 짝으로 써야 의미가 있습니다.",
    ],
    reference: { label: "React: useCallback", url: "https://react.dev/reference/react/useCallback" },
  },
  {
    id: "react-effect-setstate",
    title: "이펙트 안에서 setState 를 부르면",
    category: "React 동작 원리",
    kind: "output",
    question: "StrictMode 가 아닌 환경입니다. 화면이 처음 나타날 때 콘솔에 찍히는 줄을 차례로 쓰세요.",
    code: `function App() {
  const [n, setN] = useState(0);
  console.log("render " + n);

  useEffect(() => {
    console.log("effect " + n);
    if (n === 0) setN(1);
  }, [n]);

  return <p>{n}</p>;
}`,
    output: ["render 0", "effect 0", "render 1", "effect 1"],
    react: { clicks: [] },
    explanation: [
      "이펙트는 렌더링 결과가 화면에 반영된 뒤에 실행됩니다. 그 안에서 setState 를 부르면 렌더링이 한 번 더 일어나고, n 이 바뀌었으니 이펙트도 다시 실행됩니다.",
      "그래서 사용자는 0 이 잠깐 보였다가 1 로 바뀌는 화면을 볼 수 있습니다. props 나 state 에서 계산할 수 있는 값이라면 이펙트로 state 를 맞추지 말고 렌더링 중에 바로 계산하는 편이 낫습니다.",
      "조건 없이 setState 를 부르거나 매번 다른 값을 넣으면 렌더링과 이펙트가 끝없이 반복됩니다.",
    ],
    reference: {
      label: "React: You Might Not Need an Effect",
      url: "https://react.dev/learn/you-might-not-need-an-effect",
    },
  },
  {
    id: "react-strict-mode-effects",
    title: "StrictMode 에서 이펙트가 두 번 실행되는 이유",
    category: "React 동작 원리",
    kind: "choice",
    question:
      "개발 모드에서 <StrictMode> 로 감싼 컴포넌트가 처음 나타날 때, 아래 이펙트로 콘솔에 찍히는 것은 무엇일까요?",
    code: `useEffect(() => {
  console.log("connect");
  return () => console.log("disconnect");
}, []);`,
    choices: [
      "connect",
      "connect → connect",
      "connect → disconnect → connect",
      "disconnect → connect",
    ],
    answer: 2,
    explanation: [
      "StrictMode 는 개발 모드에서 컴포넌트를 마운트한 직후 한 번 언마운트했다가 다시 마운트하는 것처럼 동작합니다. 그래서 이펙트, 정리 함수, 이펙트 순서로 실행됩니다.",
      "정리 함수를 빠뜨려 연결이 두 개 생기는 것 같은 버그를 일찍 드러내려는 장치입니다. 운영 빌드에서는 한 번만 실행됩니다.",
      "두 번 실행돼서 문제가 생긴다면 이펙트를 막을 것이 아니라 정리 함수를 제대로 써야 합니다.",
    ],
    reference: {
      label: "React: StrictMode",
      url: "https://react.dev/reference/react/StrictMode",
    },
  },
  {
    id: "react-index-key",
    title: "배열 인덱스를 key 로 쓰면",
    category: "React 동작 원리",
    kind: "choice",
    question:
      '목록이 ["사과", "바나나"] 이고, 각 줄의 입력창(비제어)에 사과 줄에는 "빨강", 바나나 줄에는 "노랑" 을 적었습니다. 맨 앞의 "사과" 를 목록에서 지우면 화면은 어떻게 될까요?',
    code: `{items.map((item, index) => (
  <li key={index}>
    {item} <input />
  </li>
))}`,
    choices: [
      "바나나 줄 하나가 남고 입력창에는 노랑이 있다",
      "바나나 줄 하나가 남고 입력창에는 빨강이 있다",
      "바나나 줄 하나가 남고 입력창은 비어 있다",
      "key 가 겹쳐서 오류가 난다",
    ],
    answer: 1,
    explanation: [
      "지우기 전에는 key 0 이 사과, key 1 이 바나나였습니다. 지운 뒤에는 바나나가 key 0 이 됩니다. React 는 key 0 인 줄이 그대로 남고 key 1 인 줄이 사라졌다고 판단합니다.",
      "그래서 사과 줄의 DOM 과 state 가 남은 채 글자만 바나나로 바뀌고, 입력창에는 빨강이 남습니다.",
      "항목이 추가, 삭제, 정렬될 수 있다면 id 처럼 항목마다 바뀌지 않는 값을 key 로 써야 합니다.",
    ],
    reference: {
      label: "React: Rendering Lists",
      url: "https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key",
    },
  },
  {
    id: "react-controlled-input",
    title: "value 만 주고 onChange 를 빼면",
    category: "React 동작 원리",
    kind: "choice",
    question: "아래 입력창에 대한 설명으로 맞는 것은 무엇일까요?",
    code: `function App() {
  const [name, setName] = useState("Kim");
  return <input value={name} />;
}`,
    choices: [
      "처음에 Kim 이 보이고, 자유롭게 고칠 수 있다",
      "타이핑하면 name state 가 자동으로 바뀐다",
      "Kim 이 보이지만 타이핑해도 글자가 바뀌지 않고, 개발 모드에서 경고가 뜬다",
      "value 는 처음 한 번만 쓰이고 그 뒤로는 무시된다",
    ],
    answer: 2,
    explanation: [
      "value 를 넘기면 제어 컴포넌트가 됩니다. 입력창에 보이는 값은 항상 state 와 같아야 하므로, 타이핑해도 state 를 바꾸는 onChange 가 없으면 React 가 원래 값으로 되돌립니다.",
      "초기값만 정하고 이후에는 브라우저에 맡기려면 defaultValue 를 씁니다. 이것이 비제어 컴포넌트입니다.",
      "제어 컴포넌트는 입력값 검증이나 다른 state 와 연동이 쉽고, 비제어 컴포넌트는 ref 로 필요할 때만 값을 읽어 렌더링이 적습니다.",
    ],
    reference: {
      label: "React: <input>, Controlling an input with a state variable",
      url: "https://react.dev/reference/react-dom/components/input#controlling-an-input-with-a-state-variable",
    },
  },
  {
    id: "react-use-transition",
    title: "useTransition 은 무엇을 해 줄까",
    category: "React 동작 원리",
    kind: "choice",
    question:
      "검색창에 글자를 칠 때마다 수천 개의 결과 목록을 다시 그려서 입력이 버벅입니다. 목록 갱신을 startTransition 으로 감싸면 어떻게 될까요?",
    choices: [
      "목록 렌더링이 Web Worker 로 옮겨져 메인 스레드를 쓰지 않는다",
      "목록 갱신이 일정 시간 뒤로 미뤄지는 디바운스가 적용된다",
      "목록 갱신의 우선순위가 낮아져, 렌더링 중에 새 입력이 오면 그 렌더링을 멈추고 입력부터 처리한다",
      "목록을 렌더링하는 데 걸리는 시간 자체가 줄어든다",
    ],
    answer: 2,
    explanation: [
      "startTransition 안의 setState 는 급하지 않은 업데이트로 표시됩니다. React 는 이 렌더링을 잘게 나눠 진행하다가 타이핑 같은 급한 업데이트가 오면 중단하고 그것부터 처리합니다.",
      "렌더링 자체가 빨라지거나 다른 스레드로 가는 것은 아닙니다. 고정된 시간을 기다리는 디바운스와 달리 기기가 빠르면 지연 없이 바로 반영됩니다.",
      "isPending 으로 진행 중 표시를 할 수 있고, 값 하나를 늦게 따라가게 하려면 useDeferredValue 를 씁니다.",
    ],
    reference: {
      label: "React: useTransition",
      url: "https://react.dev/reference/react/useTransition",
    },
  },
  {
    id: "react-usememo-vs-usecallback",
    title: "useMemo 와 useCallback 의 차이",
    category: "React 동작 원리",
    kind: "choice",
    question: "useMemo 와 useCallback 에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "useCallback(fn, deps) 는 useMemo(() => fn, deps) 와 같은 일을 한다",
      "useMemo 는 함수를 기억하고, useCallback 은 함수의 실행 결과를 기억한다",
      "둘 다 쓰면 컴포넌트가 다시 렌더링되지 않는다",
      "의존성 배열을 비워 두면 매 렌더링마다 다시 계산한다",
    ],
    answer: 0,
    explanation: [
      "useMemo 는 함수를 실행한 결과 값을, useCallback 은 함수 자체를 의존성이 바뀔 때까지 같은 참조로 기억합니다. 그래서 useCallback(fn, deps) 는 useMemo(() => fn, deps) 와 같습니다.",
      "둘 다 컴포넌트의 렌더링을 막지 않습니다. 비싼 계산을 건너뛰거나, memo 로 감싼 자식이나 이펙트 의존성에 같은 참조를 넘길 때 의미가 있습니다.",
      "빈 배열이면 처음 한 번만 계산하고, 의존성 배열을 아예 빼면 매번 다시 계산합니다. 측정 없이 모든 곳에 쓰면 비교 비용과 코드만 늘어납니다.",
    ],
    reference: {
      label: "React: useCallback",
      url: "https://react.dev/reference/react/useCallback#how-is-usecallback-related-to-usememo",
    },
  },
  {
    id: "react-reconciliation-type",
    title: "같은 자리의 요소 타입이 바뀌면",
    category: "React 동작 원리",
    kind: "choice",
    question:
      "Counter 는 내부 state 로 숫자를 셉니다. 숫자를 5 까지 올린 뒤 isFancy 가 바뀌었습니다. 화면의 숫자는 어떻게 될까요?",
    code: `return isFancy ? (
  <section>
    <Counter />
  </section>
) : (
  <div>
    <Counter />
  </div>
);`,
    choices: [
      "5 가 그대로 남는다",
      "0 으로 초기화된다",
      "isFancy 가 true 일 때만 5 가 남는다",
      "오류가 난다",
    ],
    answer: 1,
    explanation: [
      "React 는 이전 트리와 새 트리를 비교할 때 같은 자리의 요소 타입을 먼저 봅니다. div 가 section 으로 바뀌면 그 아래 전체를 버리고 새로 만듭니다.",
      "그래서 Counter 도 언마운트됐다가 새로 마운트되어 state 가 초기값으로 돌아갑니다.",
      "state 를 지키려면 감싸는 요소의 타입과 위치를 같게 두고 className 같은 속성만 바꿉니다. 반대로 일부러 초기화하고 싶다면 key 를 바꿉니다.",
    ],
    reference: {
      label: "React: Preserving and Resetting State",
      url: "https://react.dev/learn/preserving-and-resetting-state#different-components-at-the-same-position-reset-state",
    },
  },
  {
    id: "react-nested-component-definition",
    title: "컴포넌트 안에서 컴포넌트를 선언하면",
    category: "React 동작 원리",
    kind: "choice",
    question:
      "입력창에 한 글자를 칠 때마다 입력창의 포커스가 사라지고 내용이 지워집니다. 원인은 무엇일까요?",
    code: `function Form() {
  const [count, setCount] = useState(0);

  function Field() {
    const [text, setText] = useState("");
    return (
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setCount((c) => c + 1);
        }}
      />
    );
  }

  return <Field />;
}`,
    choices: [
      "input 에 key 가 없어서",
      "Form 이 렌더링될 때마다 Field 가 새 함수로 만들어져서, React 가 다른 컴포넌트로 보고 새로 마운트하기 때문에",
      "setCount 를 함수형 업데이트로 불러서",
      "value 와 onChange 를 함께 써서",
    ],
    answer: 1,
    explanation: [
      "React 는 같은 자리의 컴포넌트가 같은 함수인지로 이전 것과 같은 컴포넌트인지 판단합니다.",
      "Field 를 Form 안에서 선언하면 Form 이 렌더링될 때마다 새 함수가 만들어집니다. React 는 이전 Field 와 다른 컴포넌트로 보고 언마운트한 뒤 새로 마운트하므로 state 와 DOM 이 사라집니다.",
      "컴포넌트는 항상 최상위에 선언하고, 필요한 값은 props 로 넘깁니다.",
    ],
    reference: {
      label: "React: Preserving and Resetting State",
      url: "https://react.dev/learn/preserving-and-resetting-state#different-components-at-the-same-position-reset-state",
    },
  },
  {
    id: "react-effect-function-dep",
    title: "의존성 배열에 컴포넌트 안 함수를 넣으면",
    category: "React 동작 원리",
    kind: "choice",
    question:
      "roomId 는 그대로인데 Chat 이 다시 렌더링될 때마다 연결이 끊겼다 다시 맺어집니다. 가장 알맞은 해결책은 무엇일까요?",
    code: `function Chat({ roomId }) {
  const [message, setMessage] = useState("");

  function createOptions() {
    return { roomId, server: "https://chat.example.com" };
  }

  useEffect(() => {
    const connection = connect(createOptions());
    return () => connection.disconnect();
  }, [createOptions]);
  // ...
}`,
    choices: [
      "의존성 배열에서 createOptions 를 빼서 빈 배열로 둔다",
      "createOptions 를 이펙트 안으로 옮기고, 의존성 배열에는 roomId 만 둔다",
      "useEffect 대신 useLayoutEffect 를 쓴다",
      "createOptions 를 화살표 함수로 바꾼다",
    ],
    answer: 1,
    explanation: [
      "컴포넌트 안에서 선언한 함수는 렌더링마다 새로 만들어집니다. 의존성 비교는 Object.is 라서 매번 바뀐 것으로 보고 이펙트를 다시 실행합니다.",
      "이펙트에서만 쓰는 함수는 이펙트 안으로 옮기면 됩니다. 그러면 이펙트가 실제로 읽는 값인 roomId 만 의존성에 남습니다.",
      "의존성에서 그냥 빼면 roomId 가 바뀌어도 다시 연결하지 않는 버그가 생깁니다. 여러 곳에서 써야 하는 함수라면 useCallback 으로 감쌀 수도 있습니다.",
    ],
    reference: {
      label: "React: Removing Effect Dependencies",
      url: "https://react.dev/learn/removing-effect-dependencies#does-some-reactive-value-change-unintentionally",
    },
  },
  {
    id: "react-lifting-state-context",
    title: "형제 컴포넌트가 state 를 함께 써야 할 때",
    category: "React 동작 원리",
    kind: "choice",
    question:
      "SearchBar 에 입력한 검색어로 형제 컴포넌트인 ResultList 를 걸러야 합니다. 두 컴포넌트는 같은 부모 아래에 바로 있습니다. 가장 먼저 고려할 방법은 무엇일까요?",
    choices: [
      "검색어 state 를 공통 부모로 올리고, 값과 변경 함수를 props 로 내려 준다",
      "SearchBar 에서 전역 변수에 검색어를 저장하고 ResultList 가 읽는다",
      "ResultList 가 ref 로 SearchBar 의 input 값을 직접 읽는다",
      "무조건 Context 를 만든다",
    ],
    answer: 0,
    explanation: [
      "여러 컴포넌트가 같은 데이터를 보아야 하면, 그 데이터를 가장 가까운 공통 부모로 올립니다(state 끌어올리기). 데이터가 한곳에만 있으니 화면이 서로 어긋나지 않습니다.",
      "전역 변수나 ref 로 읽은 값은 바뀌어도 렌더링을 일으키지 않아 화면이 갱신되지 않습니다.",
      "props 를 쓰지도 않는 중간 컴포넌트를 여러 단계 거쳐야 할 때(prop drilling) Context 를 고려합니다. 바로 아래 자식에게 주는 정도라면 props 가 더 단순하고 흐름이 잘 보입니다.",
    ],
    reference: {
      label: "React: Sharing State Between Components",
      url: "https://react.dev/learn/sharing-state-between-components",
    },
  },
  {
    id: "react-19-features",
    title: "React 19 에서 달라진 것",
    category: "React 동작 원리",
    kind: "choice",
    question: "React 19 에 대한 설명으로 틀린 것은 무엇일까요?",
    choices: [
      "함수 컴포넌트는 ref 를 일반 prop 처럼 받을 수 있어서 forwardRef 가 없어도 된다",
      "use 로 Promise 나 Context 를 읽을 수 있고, 조건문 안에서도 부를 수 있다",
      "useOptimistic 으로 서버 응답 전에 화면을 먼저 바꿔 보여 줄 수 있다",
      "use 를 쓰면 Promise 를 컴포넌트 안에서 매 렌더링마다 새로 만들어도 자동으로 캐시된다",
    ],
    answer: 3,
    explanation: [
      "React 19 부터 함수 컴포넌트는 ref 를 prop 으로 받습니다. use 는 다른 Hook 과 달리 조건문이나 반복문 안에서도 부를 수 있고, Promise 가 끝날 때까지 가장 가까운 Suspense 를 보여 줍니다.",
      "use 는 Promise 를 캐시하지 않습니다. 클라이언트 컴포넌트 안에서 렌더링마다 fetch 로 새 Promise 를 만들면 매번 다시 요청하고 다시 일시 중단됩니다. 서버 컴포넌트에서 만든 Promise 를 넘기거나, 캐시하는 라이브러리를 써야 합니다.",
      "그 밖에 form 의 action 에 함수를 넘기는 Actions, useActionState, useFormStatus 가 추가됐습니다.",
    ],
    reference: {
      label: "React: React v19",
      url: "https://react.dev/blog/2024/12/05/react-19",
    },
  },
];
