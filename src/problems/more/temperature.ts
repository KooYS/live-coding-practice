import type { Problem } from "../types";

const quick = `import { useState } from "react";

type Scale = "c" | "f";

function convert(value: string, from: Scale): string {
  if (value.trim() === "") return "";
  const number = Number(value);
  if (Number.isNaN(number)) return "";
  const result = from === "c" ? (number * 9) / 5 + 32 : ((number - 32) * 5) / 9;
  // String() drops trailing zeros: 212, not 212.0.
  return String(Math.round(result * 10) / 10);
}

// Has no state of its own: the parent owns the value and decides what it shows.
function TemperatureInput(props: { label: string; value: string; onChange: (value: string) => void }) {
  return <input aria-label={props.label} value={props.value} onChange={(event) => props.onChange(event.target.value)} />;
}

export default function App() {
  // One source of truth: the last typed value and which input it came from.
  // The other input is computed, so the two can never drift apart.
  const [source, setSource] = useState<{ scale: Scale; value: string }>({ scale: "c", value: "" });

  const celsius = source.scale === "c" ? source.value : convert(source.value, "f");
  const fahrenheit = source.scale === "f" ? source.value : convert(source.value, "c");

  return (
    <div>
      <TemperatureInput label="섭씨" value={celsius} onChange={(value) => setSource({ scale: "c", value })} />
      <TemperatureInput label="화씨" value={fahrenheit} onChange={(value) => setSource({ scale: "f", value })} />
    </div>
  );
}
`;

const practical = `import { useId, useState } from "react";

type Scale = "c" | "f";

// Rounds half away from zero. Math.round(-1.5) is -1, so negative values would round toward zero.
function round1(value: number) {
  return (Math.sign(value) * Math.round(Math.abs(value) * 10)) / 10;
}

function convert(value: string, from: Scale): string {
  if (value.trim() === "") return "";
  const number = Number(value);
  // isFinite also rejects "Infinity", which Number() accepts.
  if (!Number.isFinite(number)) return "";
  const result = from === "c" ? (number * 9) / 5 + 32 : ((number - 32) * 5) / 9;
  // String(-0) is "0", so -0.01 shows as 0, not -0.
  return String(round1(result));
}

function TemperatureInput(props: { label: string; unit: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div>
      {/* A visible label instead of aria-label: the name stays on screen and clicking it focuses the input. */}
      <label htmlFor={id}>{props.label}</label>{" "}
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />{" "}
      <span aria-hidden="true">{props.unit}</span>
    </div>
  );
}

export default function App() {
  // Only the last typed value is state. Storing both temperatures would need every
  // change to update two values, and a rounded value fed back would drift: 20.55 -> 69 -> 20.6.
  const [source, setSource] = useState<{ scale: Scale; value: string }>({ scale: "c", value: "" });

  const celsius = source.scale === "c" ? source.value : convert(source.value, "f");
  const fahrenheit = source.scale === "f" ? source.value : convert(source.value, "c");

  return (
    <fieldset>
      <legend>온도 변환</legend>
      <TemperatureInput label="섭씨" unit="°C" value={celsius} onChange={(value) => setSource({ scale: "c", value })} />
      <TemperatureInput label="화씨" unit="°F" value={fahrenheit} onChange={(value) => setSource({ scale: "f", value })} />
    </fieldset>
  );
}
`;

const scalable = `import { useId, useState } from "react";

// Every unit converts to and from one base unit (Celsius), so N units need N entries, not N x N formulas.
// Adding Kelvin is one more entry: toBase: (k) => k - 273.15, fromBase: (c) => c + 273.15.
type Unit = { id: string; label: string; symbol: string; toBase: (value: number) => number; fromBase: (base: number) => number };

const UNITS: Unit[] = [
  { id: "c", label: "섭씨", symbol: "°C", toBase: (c) => c, fromBase: (c) => c },
  { id: "f", label: "화씨", symbol: "°F", toBase: (f) => ((f - 32) * 5) / 9, fromBase: (c) => (c * 9) / 5 + 32 },
];

const round1 = (value: number) => (Math.sign(value) * Math.round(Math.abs(value) * 10)) / 10;

function parse(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Pure: what each input shows, given the one value the user typed.
function display(source: { unitId: string; value: string }, units: Unit[]): Record<string, string> {
  const from = units.find((unit) => unit.id === source.unitId);
  const number = parse(source.value);
  const base = from && number !== null ? from.toBase(number) : null;
  return Object.fromEntries(
    units.map((unit) => [
      unit.id,
      unit.id === source.unitId ? source.value : base === null ? "" : String(round1(unit.fromBase(base))),
    ])
  );
}

function UnitInput(props: { unit: Unit; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{props.unit.label}</label>{" "}
      <input id={id} inputMode="decimal" autoComplete="off" value={props.value} onChange={(event) => props.onChange(event.target.value)} />{" "}
      <span aria-hidden="true">{props.unit.symbol}</span>
    </div>
  );
}

function UnitConverter({ legend, units }: { legend: string; units: Unit[] }) {
  const [source, setSource] = useState({ unitId: units[0].id, value: "" });
  const values = display(source, units);

  return (
    <fieldset>
      <legend>{legend}</legend>
      {units.map((unit) => (
        <UnitInput key={unit.id} unit={unit} value={values[unit.id]} onChange={(value) => setSource({ unitId: unit.id, value })} />
      ))}
    </fieldset>
  );
}

export default function App() {
  return <UnitConverter legend="온도 변환" units={UNITS} />;
}
`;

export const temperature: Problem = {
  id: "temperature",
  title: "온도 변환기 (상태 끌어올리기)",
  category: "구조",
  minutes: 15,
  summary: "섭씨와 화씨 입력창이 서로의 값을 따라가도록 만든다.",
  requirements: [
    '입력창이 2개 있고 aria-label 은 각각 "섭씨" 와 "화씨" 다. 처음에는 둘 다 비어 있다.',
    "한쪽에 숫자를 쓰면 다른 쪽에 변환한 값이 나타난다. 화씨 = 섭씨 × 9 / 5 + 32",
    "변환한 값은 소수 첫째 자리까지 반올림하고, 필요 없는 0 은 붙이지 않는다. 예: 212, 98.6",
    "입력을 지우거나 숫자가 아닌 글자를 쓰면 다른 쪽은 빈칸이 된다.",
    "방금 직접 쓴 입력창의 값은 쓴 그대로 남는다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <input aria-label="섭씨" />
      <input aria-label="화씨" />
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const celsius = () => screen.getByLabelText("섭씨") as HTMLInputElement;
const fahrenheit = () => screen.getByLabelText("화씨") as HTMLInputElement;
const type = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });

test("처음에는 둘 다 비어 있다", () => {
  render(<App />);
  expect(celsius().value).toBe("");
  expect(fahrenheit().value).toBe("");
});

test("섭씨를 쓰면 화씨가 나온다", () => {
  render(<App />);
  type(celsius(), "100");
  expect(fahrenheit().value).toBe("212");
  expect(celsius().value).toBe("100");
});

test("화씨를 쓰면 섭씨가 나온다", () => {
  render(<App />);
  type(fahrenheit(), "32");
  expect(celsius().value).toBe("0");
  expect(fahrenheit().value).toBe("32");
});

test("소수 첫째 자리까지 반올림한다", () => {
  render(<App />);
  type(celsius(), "37");
  expect(fahrenheit().value).toBe("98.6");
  type(fahrenheit(), "98.6");
  expect(celsius().value).toBe("37");
  type(celsius(), "20.55");
  expect(fahrenheit().value).toBe("69");
});

test("지우면 다른 쪽도 빈칸이 된다", () => {
  render(<App />);
  type(celsius(), "100");
  type(celsius(), "");
  expect(fahrenheit().value).toBe("");
});

test("숫자가 아니면 다른 쪽은 빈칸이 된다", () => {
  render(<App />);
  type(fahrenheit(), "abc");
  expect(celsius().value).toBe("");
  expect(fahrenheit().value).toBe("abc");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 상태 끌어올리기를 보여 주며 통과시켜야 할 때. 면접 첫 답안으로 무난하다.",
      points: [
        "부모가 '마지막으로 친 값과 어느 칸에서 쳤는지'만 state 로 가진다. 다른 칸의 값은 렌더 중에 변환해서 만든다.",
        "입력 컴포넌트는 state 가 없다. 값과 onChange 를 props 로 받는 제어 컴포넌트라서 두 칸이 같은 원천을 본다.",
        "직접 친 칸은 변환을 거치지 않고 친 그대로 보여 준다. '98.6' 을 치는 도중의 '98.' 이 '98' 로 바뀌지 않는다.",
        "한계: 이름이 aria-label 뿐이라 화면에 보이지 않고, Number(\"Infinity\") 같은 값도 숫자로 받는다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 '실제 서비스라면?'이라는 질문이 나올 때.",
      points: [
        "aria-label 대신 보이는 label 을 htmlFor 로 연결한다. 이름이 화면에 남고 label 을 눌러도 입력창에 포커스가 간다. 접근 가능한 이름은 그대로 '섭씨', '화씨' 다.",
        "inputMode=\"decimal\" 로 모바일에서 숫자 키패드를 띄운다. type=\"number\" 는 쓰지 않는다. 숫자가 아닌 값을 빈 문자열로 바꿔 버려서, 친 그대로 남겨야 하는 'abc' 가 사라진다.",
        "Number.isFinite 로 'Infinity' 를 막고, 음수는 0 에서 먼 쪽으로 반올림한다. Math.round(-1.5) 는 -1 이라서 그대로 쓰면 음수만 0 쪽으로 치우친다.",
        "fieldset 과 legend 로 두 입력을 한 묶음으로 알린다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "켈빈, 길이, 무게처럼 단위가 더 늘어난다는 말이 나올 때.",
      points: [
        "단위마다 기준 단위(섭씨)로 가는 함수와 돌아오는 함수만 정의한다. 단위가 N 개면 함수가 N 쌍이다. 단위끼리 직접 변환하면 N×(N-1) 개가 필요하다.",
        "state 는 여전히 '어느 단위에 무엇을 쳤는지' 하나다. 나머지 칸은 display 순수 함수가 계산한다.",
        "켈빈을 넣으려면 UNITS 에 한 줄만 더한다. 화면 코드는 바뀌지 않는다.",
        "지금 과한 이유: 단위가 둘이면 공식 두 줄이 가장 읽기 쉽고, 기준 단위를 거치는 단계가 하나 더 생긴다.",
        "+ 로 바뀌는 조건: 단위가 셋 이상이 되거나, 같은 변환기를 길이나 무게에도 써야 할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "섭씨와 화씨를 둘 다 state 로 두면 안 되나요?",
      answer:
        "한 값에서 계산되는 두 값을 모두 저장하면 입력할 때마다 둘을 함께 바꿔야 하고, 하나를 빠뜨리면 어긋난다. 반올림한 값이 다시 원본이 되면서 값이 흘러가기도 한다. 섭씨 20.55 를 치면 화씨는 69 가 되는데, 이 69 를 기준으로 섭씨를 다시 계산하면 20.6 이다. 친 값 하나와 어느 칸인지만 저장하면 이런 일이 없다.",
    },
    {
      question: "섭씨 숫자 하나만 저장하고 두 칸을 모두 계산하면 안 되나요?",
      answer:
        "그러면 화씨 칸에 친 값도 섭씨로 바꿨다가 다시 화씨로 되돌려 보여 줘야 한다. '98.' 은 숫자로 바뀌는 순간 점이 사라져 98.6 을 칠 수 없고, '1.50' 은 '1.5' 가 된다. '직접 쓴 칸은 쓴 그대로 남는다'는 요구사항을 지키려면 친 문자열과 그 출처(scale)를 함께 저장해야 한다.",
    },
    {
      question: "왜 state 를 부모로 끌어올렸나요? 각 입력이 state 를 가지면요?",
      answer:
        "두 입력이 같은 데이터를 보여 줘야 하는데 각자 state 를 가지면 서로를 바꿀 방법이 없다. 이펙트로 한쪽 변경을 다른 쪽에 복사하면 렌더가 두 번 일어나고, 서로를 갱신하다 루프가 생기기 쉽다. 공통 부모가 state 를 갖고 자식은 값과 onChange 만 받으면 원천이 하나가 된다.",
    },
    {
      question: "제어 컴포넌트 대신 비제어(defaultValue + ref)로 하면?",
      answer:
        "비제어 입력은 값을 DOM 이 가진다. 한 칸의 입력에 따라 다른 칸의 값을 바꿔야 하는 이 문제에서는 결국 ref 로 다른 칸의 DOM 값을 직접 써야 해서, React 가 아는 값과 화면의 값이 따로 놀게 된다. 값이 서로 의존하거나 즉시 화면에 반영해야 하면 제어 컴포넌트가 맞다. 제출할 때만 값을 읽는 큰 폼이라면 비제어가 렌더가 적어 유리하다.",
    },
    {
      question: "Math.round(x * 10) / 10 은 항상 정확한가요?",
      answer:
        "아니다. 계산 결과가 2진수 오차로 .5 경계 바로 아래에 떨어지면 반대로 반올림된다. 섭씨 -17.25 의 화씨는 정확히 0.95 인데 JS 로 계산하면 0.9499999999999993 이라서 1 이 아니라 0.9 가 나온다. 온도 표시에서는 받아들일 만한 오차다. 돈처럼 정확해야 하면 정수 단위로 계산하거나 decimal 라이브러리를 쓴다. toFixed 도 같은 2진수 값을 쓰므로 해결책이 아니다.",
    },
  ],
};
