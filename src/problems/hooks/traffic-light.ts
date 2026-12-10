import type { Problem } from "../types";

export const trafficLight: Problem = {
  id: "traffic-light",
  title: "신호등",
  category: "이펙트와 비동기",
  minutes: 10,
  summary: "색마다 머무는 시간이 다른 신호등을 setTimeout 으로 돌린다.",
  requirements: [
    'data-testid="light" 요소에 지금 색을 "빨강", "초록", "노랑" 중 하나로 표시한다.',
    "처음에는 빨강이다.",
    "빨강은 3초, 초록은 2초, 노랑은 1초 동안 머문 뒤 다음 색으로 바뀐다.",
    "순서는 빨강 → 초록 → 노랑 → 빨강 … 으로 끝없이 반복된다.",
    "화면에서 사라지면 타이머를 정리한다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <div data-testid="light">빨강</div>
    </div>
  );
}
`,
  tests: `import { render, screen, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const light = () => screen.getByTestId("light").textContent;
const wait = (ms: number) => act(() => advanceTimers(ms));

test("처음에는 빨강이다", () => {
  useFakeTimers();
  render(<App />);
  expect(light()).toBe("빨강");
});

test("빨강은 3초 뒤에 초록이 된다", () => {
  useFakeTimers();
  render(<App />);
  wait(2999);
  expect(light()).toBe("빨강");
  wait(1);
  expect(light()).toBe("초록");
});

test("초록은 2초, 노랑은 1초 머문다", () => {
  useFakeTimers();
  render(<App />);
  wait(3000);
  wait(1999);
  expect(light()).toBe("초록");
  wait(1);
  expect(light()).toBe("노랑");
  wait(999);
  expect(light()).toBe("노랑");
  wait(1);
  expect(light()).toBe("빨강");
});

test("끝없이 반복된다", () => {
  useFakeTimers();
  render(<App />);
  const seen: (string | null)[] = [];
  for (const ms of [3000, 2000, 1000, 3000, 2000, 1000]) {
    wait(ms);
    seen.push(light());
  }
  expect(seen).toEqual(["초록", "노랑", "빨강", "초록", "노랑", "빨강"]);
});
`,
  solution: `import { useEffect, useState } from "react";

const ORDER = ["빨강", "초록", "노랑"];
const DURATION: Record<string, number> = { 빨강: 3000, 초록: 2000, 노랑: 1000 };

export default function App() {
  const [index, setIndex] = useState(0);
  const color = ORDER[index];

  // 색이 바뀔 때마다 그 색의 시간만큼 타이머를 새로 건다.
  useEffect(() => {
    const id = setTimeout(() => setIndex((i) => (i + 1) % ORDER.length), DURATION[color]);
    return () => clearTimeout(id);
  }, [color]);

  return (
    <div>
      <div data-testid="light">{color}</div>
    </div>
  );
}
`,
};
