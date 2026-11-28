// Questions that are answered, not coded: predict console output, or pick one choice.

export type QuizCategory = "출력 예측" | "개념 확인";

type QuizBase = {
  id: string;
  title: string;
  category: QuizCategory;
  question: string;
  code?: string;
  /** Shown after answering. One paragraph per item. */
  explanation: string[];
  reference?: { label: string; url: string };
};

/** The answer is the console output, one line per entry. */
export type OutputQuiz = QuizBase & { kind: "output"; output: string[] };
export type ChoiceQuiz = QuizBase & { kind: "choice"; choices: string[]; answer: number };
export type Quiz = OutputQuiz | ChoiceQuiz;

const MDN_THIS = {
  label: "MDN: this",
  url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this",
};
const MDN_EXECUTION = {
  label: "MDN: JavaScript execution model",
  url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model",
};
const REACT_RSC = {
  label: "React: Server Components",
  url: "https://react.dev/reference/rsc/server-components",
};

export const quizzes: Quiz[] = [
  {
    id: "this-lost-method",
    title: "this: 떼어 낸 메서드",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `"use strict";

const counter = {
  count: 10,
  getCount() {
    return this.count;
  },
};

const loose = counter.getCount;
const bound = counter.getCount.bind({ count: 99 });

console.log(counter.getCount());
try {
  console.log(loose());
} catch (error) {
  console.log(error.name);
}
console.log(bound());
console.log(bound.call({ count: 1 }));`,
    output: ["10", "TypeError", "99", "99"],
    explanation: [
      "this 는 함수가 어디에 정의됐는지가 아니라 어떻게 호출됐는지로 정해집니다. counter.getCount() 는 점 앞의 counter 가 this 입니다.",
      "loose() 는 점 없이 호출했으므로 this 가 없습니다. strict 모드에서는 undefined 라서 this.count 를 읽다가 TypeError 가 납니다.",
      "bind 로 고정한 this 는 call 이나 apply 로도 바꿀 수 없습니다. 그래서 마지막 줄도 99 입니다.",
    ],
    reference: MDN_THIS,
  },
  {
    id: "this-arrow-callback",
    title: "this: 콜백 안의 일반 함수와 화살표 함수",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `"use strict";

const timer = {
  label: "A",
  regular() {
    return [1].map(function () {
      return this === undefined ? "undefined" : this.label;
    })[0];
  },
  arrow() {
    return [1].map(() => this.label)[0];
  },
};

console.log(timer.regular());
console.log(timer.arrow());

const { arrow } = timer;
try {
  console.log(arrow());
} catch (error) {
  console.log(error.name);
}`,
    output: ["undefined", "A", "TypeError"],
    explanation: [
      "map 에 넘긴 일반 함수는 map 이 점 없이 호출합니다. strict 모드라서 그 안의 this 는 undefined 입니다.",
      "화살표 함수는 자기 this 가 없고, 자신을 감싼 함수의 this 를 그대로 씁니다. timer.arrow() 로 호출했으니 바깥 this 는 timer 이고 결과는 A 입니다.",
      "화살표 함수가 this 를 고정해 주는 것은 아닙니다. 바깥 메서드 arrow 를 떼어 내 호출하면 바깥 this 가 undefined 가 되고, 화살표 함수도 그 undefined 를 물려받아 TypeError 가 납니다.",
    ],
    reference: MDN_THIS,
  },
  {
    id: "this-class-handler",
    title: "this: 클래스 메서드를 콜백으로 넘기기",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `class Button {
  constructor(label) {
    this.label = label;
    this.handleArrow = () => this.label;
  }
  handleMethod() {
    return this.label;
  }
}

const button = new Button("저장");
const run = (callback) => {
  try {
    return callback();
  } catch (error) {
    return error.name;
  }
};

console.log(run(button.handleArrow));
console.log(run(button.handleMethod));
console.log(run(button.handleMethod.bind(button)));
console.log(run(() => button.handleMethod()));`,
    output: ["저장", "TypeError", "저장", "저장"],
    explanation: [
      "handleArrow 는 생성자 안에서 만든 화살표 함수라서, 어디로 넘겨도 생성자의 this(인스턴스)를 씁니다.",
      "handleMethod 를 값으로 넘기면 run 이 점 없이 호출합니다. 클래스 본문은 항상 strict 모드이므로 this 는 undefined 이고 TypeError 가 납니다.",
      "bind 로 묶거나 화살표 함수로 감싸 button.handleMethod() 형태로 호출하면 this 가 유지됩니다. React 클래스 컴포넌트에서 이벤트 핸들러를 bind 하던 이유가 이것입니다.",
    ],
    reference: MDN_THIS,
  },
  {
    id: "event-loop-basic",
    title: "이벤트 루프: 타이머와 마이크로태스크",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 글자를 한 줄에 하나씩 차례로 쓰세요.",
    code: `console.log("A");

setTimeout(() => console.log("B"), 0);

Promise.resolve().then(() => console.log("C"));

queueMicrotask(() => console.log("D"));

console.log("E");`,
    output: ["A", "E", "C", "D", "B"],
    explanation: [
      "동기 코드가 먼저 끝까지 실행됩니다. 그래서 A, E 가 먼저입니다.",
      "현재 실행 중인 코드가 끝나면 마이크로태스크 큐를 전부 비웁니다. then 콜백과 queueMicrotask 콜백이 등록한 순서대로 C, D 를 찍습니다.",
      "setTimeout 콜백은 태스크 큐에 들어가며, 마이크로태스크 큐가 빈 뒤에야 실행됩니다. 지연 시간이 0 이어도 B 가 마지막입니다.",
    ],
    reference: MDN_EXECUTION,
  },
  {
    id: "event-loop-async-await",
    title: "이벤트 루프: async 와 await",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 숫자를 한 줄에 하나씩 차례로 쓰세요.",
    code: `async function first() {
  console.log("1");
  await second();
  console.log("2");
}

async function second() {
  console.log("3");
}

console.log("4");
first();
Promise.resolve().then(() => console.log("5"));
console.log("6");`,
    output: ["4", "1", "3", "6", "2", "5"],
    explanation: [
      "async 함수는 첫 await 를 만나기 전까지 동기로 실행됩니다. first() 를 호출하면 1 을 찍고, second() 안으로 들어가 3 까지 바로 찍습니다.",
      "await 뒤의 코드는 마이크로태스크로 미뤄집니다. first 는 여기서 멈추고 호출한 쪽으로 돌아가므로 6 이 먼저 찍힙니다.",
      "동기 코드가 끝난 뒤 마이크로태스크를 등록한 순서대로 실행합니다. await 의 이어지는 부분(2)이 then 콜백(5)보다 먼저 등록됐습니다.",
    ],
    reference: MDN_EXECUTION,
  },
  {
    id: "event-loop-nested",
    title: "이벤트 루프: 태스크 사이의 마이크로태스크",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 글자를 한 줄에 하나씩 차례로 쓰세요.",
    code: `setTimeout(() => {
  console.log("T1");
  Promise.resolve().then(() => console.log("M1"));
}, 0);

setTimeout(() => console.log("T2"), 0);

Promise.resolve().then(() => {
  console.log("M2");
  setTimeout(() => console.log("T3"), 0);
});

console.log("S");`,
    output: ["S", "M2", "T1", "M1", "T2", "T3"],
    explanation: [
      "동기 코드 S 가 먼저이고, 이어서 마이크로태스크 M2 가 실행됩니다. M2 안에서 등록한 타이머 T3 는 이미 등록된 T1, T2 뒤에 줄을 섭니다.",
      "태스크는 한 번에 하나만 실행하고, 태스크 하나가 끝날 때마다 마이크로태스크 큐를 비웁니다. 그래서 T1 다음에 T2 가 아니라 M1 이 옵니다.",
      "그 뒤 남은 타이머가 등록한 순서대로 T2, T3 를 찍습니다.",
    ],
    reference: MDN_EXECUTION,
  },
  {
    id: "closure-var-let",
    title: "클로저: 반복문 안의 var 와 let",
    category: "출력 예측",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log("var " + i), 0);
}

for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log("let " + j), 0);
}`,
    output: ["var 3", "var 3", "var 3", "let 0", "let 1", "let 2"],
    explanation: [
      "var 는 함수(여기서는 전역) 범위라서 변수 i 가 하나뿐입니다. 콜백 세 개가 같은 i 를 보고, 타이머가 실행될 때는 반복이 끝나 i 가 3 입니다.",
      "let 은 반복마다 새 변수 j 를 만듭니다. 콜백마다 자기 차례의 j 를 기억하므로 0, 1, 2 가 찍힙니다.",
      "React 에서 오래된 state 를 보는 버그도 같은 원리입니다. 함수는 만들어질 때의 변수를 기억합니다.",
    ],
  },
  {
    id: "state-snapshot",
    title: "React: setState 직후의 값",
    category: "개념 확인",
    kind: "choice",
    question: "화면이 처음 나타난 뒤 버튼을 한 번 눌렀습니다. 콘솔에 찍히는 값은 무엇일까요?",
    code: `function Counter() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
    console.log(count);
  }

  return <button onClick={handleClick}>{count}</button>;
}`,
    choices: ["1", "0", "undefined", "렌더링 타이밍에 따라 0 또는 1"],
    answer: 1,
    explanation: [
      "state 는 렌더링 한 번 동안 고정된 값입니다. setCount 는 변수 count 를 바꾸지 않고, 다음 렌더링을 요청할 뿐입니다.",
      "handleClick 은 count 가 0 이던 렌더링에서 만들어진 함수이므로, 그 안의 count 는 끝까지 0 입니다. 화면의 숫자는 다음 렌더링에서 1 이 됩니다.",
      "바뀐 값을 바로 써야 하면 const next = count + 1 처럼 변수에 담아 쓰면 됩니다.",
    ],
    reference: {
      label: "React: State as a Snapshot",
      url: "https://react.dev/learn/state-as-a-snapshot",
    },
  },
  {
    id: "effect-order",
    title: "React: 이펙트와 정리 함수의 순서",
    category: "개념 확인",
    kind: "choice",
    question:
      "StrictMode 가 아닌 환경에서 id 가 1 인 채로 화면에 나타난 뒤, id 가 2 로 바뀌었습니다. 바뀌는 순간 콘솔에 찍히는 순서는 무엇일까요?",
    code: `function Profile({ id }) {
  console.log("render " + id);

  useEffect(() => {
    console.log("effect " + id);
    return () => console.log("cleanup " + id);
  }, [id]);

  return null;
}`,
    choices: [
      "cleanup 1 → render 2 → effect 2",
      "render 2 → effect 2 → cleanup 1",
      "render 2 → cleanup 1 → effect 2",
      "render 2 → cleanup 2 → effect 2",
    ],
    answer: 2,
    explanation: [
      "먼저 새 props 로 렌더링합니다. 그래서 render 2 가 가장 먼저입니다.",
      "화면 반영이 끝나면, 의존성이 바뀐 이펙트에 대해 이전 렌더링의 정리 함수를 먼저 실행하고 그다음 새 이펙트를 실행합니다.",
      "정리 함수는 자신이 만들어진 렌더링의 값을 기억합니다. 그래서 cleanup 2 가 아니라 cleanup 1 입니다.",
    ],
    reference: {
      label: "React: Lifecycle of Reactive Effects",
      url: "https://react.dev/learn/lifecycle-of-reactive-effects",
    },
  },
  {
    id: "rsc-cannot",
    title: "서버 컴포넌트: 할 수 없는 일",
    category: "개념 확인",
    kind: "choice",
    question: "React 서버 컴포넌트 안에서 할 수 없는 것은 무엇일까요?",
    choices: [
      "async 함수로 만들어 데이터베이스에서 직접 데이터를 읽는다",
      "useState 로 입력창의 값을 관리한다",
      "클라이언트 컴포넌트를 불러와 자식으로 렌더링한다",
      "서버에만 있는 비밀 키로 외부 API 를 호출한다",
    ],
    answer: 1,
    explanation: [
      "서버 컴포넌트는 서버에서 한 번 실행되고 결과만 브라우저로 갑니다. 브라우저에서 다시 실행되지 않으므로 useState, useEffect 같은 훅과 onClick 같은 이벤트 핸들러를 쓸 수 없습니다.",
      '상호작용이 필요한 부분은 파일 맨 위에 "use client" 를 쓴 클라이언트 컴포넌트로 분리하고, 서버 컴포넌트가 그것을 자식으로 렌더링합니다.',
      "나머지 셋은 서버 컴포넌트의 대표적인 쓰임새입니다.",
    ],
    reference: REACT_RSC,
  },
  {
    id: "rsc-benefit",
    title: "서버 컴포넌트: 쓰는 이유",
    category: "개념 확인",
    kind: "choice",
    question: "서버 컴포넌트에 대한 설명으로 틀린 것은 무엇일까요?",
    choices: [
      "서버 컴포넌트의 코드와 그 안에서만 쓰는 라이브러리는 브라우저 번들에 포함되지 않는다",
      "데이터가 있는 곳 가까이에서 불러오므로 브라우저와 서버 사이의 왕복 요청을 줄일 수 있다",
      "브라우저에서 state 가 바뀌면 서버 컴포넌트도 브라우저에서 자동으로 다시 렌더링된다",
      "접근 토큰 같은 비밀 값을 브라우저로 보내지 않고 쓸 수 있다",
    ],
    answer: 2,
    explanation: [
      "서버 컴포넌트는 브라우저에서 실행되지 않습니다. 브라우저의 state 변화로 다시 렌더링되는 것은 클라이언트 컴포넌트뿐이고, 서버 컴포넌트를 새로 그리려면 서버에 다시 요청해야 합니다.",
      "나머지 셋이 서버 컴포넌트를 쓰는 주된 이유입니다. 번들이 작아지고, 데이터를 서버에서 바로 읽고, 비밀 값이 노출되지 않습니다.",
    ],
    reference: REACT_RSC,
  },
  {
    id: "flex-wrap-default",
    title: "CSS: flex-wrap 을 쓰지 않으면",
    category: "개념 확인",
    kind: "choice",
    question:
      "너비 300px 인 컨테이너 안에, 글자가 짧게 들어 있는 너비 150px 상자가 3개 있습니다. 컨테이너에 display: flex 만 지정하고 다른 flex 속성은 건드리지 않았습니다. 어떻게 보일까요?",
    code: `.container { display: flex; width: 300px; }
.box { width: 150px; }`,
    choices: [
      "한 줄에 2개가 들어가고 세 번째 상자는 다음 줄로 넘어간다",
      "상자가 150px 를 유지한 채 컨테이너 밖으로 150px 만큼 넘친다",
      "세 번째 상자가 화면에 보이지 않는다",
      "상자가 100px 씩으로 줄어들어 한 줄에 3개가 들어간다",
    ],
    answer: 3,
    explanation: [
      "flex-wrap 의 기본값은 nowrap 이라서 모든 상자를 한 줄에 놓습니다.",
      "flex-shrink 의 기본값은 1 이므로, 자리가 모자라면 상자들이 같은 비율로 줄어듭니다. 450px 이 300px 에 맞춰져 각각 100px 이 됩니다.",
      "다음 줄로 넘기려면 컨테이너에 flex-wrap: wrap 을 줘야 합니다. 줄어들지 않게 하려면 상자에 flex-shrink: 0 을 줍니다.",
    ],
    reference: {
      label: "MDN: flex-wrap",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/flex-wrap",
    },
  },
];

export const quizCategories: QuizCategory[] = ["출력 예측", "개념 확인"];

export const getQuiz = (id: string) => quizzes.find((quiz) => quiz.id === id);
