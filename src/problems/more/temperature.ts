import type { Problem } from "../types";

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
  solution: `import { useState } from "react";

type Scale = "c" | "f";

function convert(value: string, from: Scale): string {
  if (value.trim() === "") return "";
  const number = Number(value);
  if (Number.isNaN(number)) return "";
  const result = from === "c" ? (number * 9) / 5 + 32 : ((number - 32) * 5) / 9;
  return String(Math.round(result * 10) / 10);
}

function TemperatureInput(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      {props.label}{" "}
      <input
        aria-label={props.label}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

export default function App() {
  // The parent keeps the last typed value and which input it came from.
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
`,
};
