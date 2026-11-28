import type { Problem } from "./types";

export const countdown: Problem = {
  id: "countdown",
  title: "카운트다운 타이머",
  category: "이펙트와 비동기",
  minutes: 15,
  summary: "시작, 일시정지, 리셋이 되는 초 단위 카운트다운을 만든다.",
  requirements: [
    "App 은 seconds 를 props 로 받는다. 기본값은 10이다.",
    'data-testid="time" 요소에 남은 초를 숫자로 표시한다.',
    '"시작" 을 누르면 1초마다 1씩 줄어든다. 여러 번 눌러도 빨라지지 않는다.',
    '0이 되면 멈추고 "끝" 문구를 보여 준다. 0 아래로 내려가지 않는다.',
    '"일시정지" 를 누르면 멈추고, "시작" 을 다시 누르면 이어서 줄어든다.',
    '"리셋" 을 누르면 처음 값으로 돌아가고 멈춘다.',
  ],
  starter: `type Props = { seconds?: number };

export default function App({ seconds = 10 }: Props) {
  return (
    <div>
      <span data-testid="time">{seconds}</span>
      <button>시작</button>
      <button>일시정지</button>
      <button>리셋</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const time = () => screen.getByTestId("time").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

// 가짜 시계를 1초씩 n번 돌린다.
function tick(times: number) {
  for (let i = 0; i < times; i++) act(() => advanceTimers(1000));
}

test("처음에는 seconds 값을 보여 주고 저절로 줄어들지 않는다", () => {
  useFakeTimers();
  render(<App seconds={3} />);
  expect(time()).toBe("3");
  tick(2);
  expect(time()).toBe("3");
});

test("시작하면 1초마다 1씩 줄어든다", () => {
  useFakeTimers();
  render(<App seconds={3} />);
  click("시작");
  tick(1);
  expect(time()).toBe("2");
  tick(1);
  expect(time()).toBe("1");
});

test("0이 되면 멈추고 끝 문구를 보여 준다", () => {
  useFakeTimers();
  render(<App seconds={2} />);
  click("시작");
  expect(screen.queryByText("끝")).toBeNull();
  tick(2);
  expect(time()).toBe("0");
  expect(screen.getByText("끝")).toBeTruthy();
  tick(3);
  expect(time()).toBe("0");
});

test("일시정지하면 멈추고 시작하면 이어서 줄어든다", () => {
  useFakeTimers();
  render(<App seconds={5} />);
  click("시작");
  tick(1);
  click("일시정지");
  tick(2);
  expect(time()).toBe("4");
  click("시작");
  tick(1);
  expect(time()).toBe("3");
});

test("리셋하면 처음 값으로 돌아가고 멈춘다", () => {
  useFakeTimers();
  render(<App seconds={5} />);
  click("시작");
  tick(2);
  click("리셋");
  expect(time()).toBe("5");
  tick(2);
  expect(time()).toBe("5");
});

test("시작을 여러 번 눌러도 빨라지지 않는다", () => {
  useFakeTimers();
  render(<App seconds={5} />);
  click("시작");
  click("시작");
  tick(1);
  expect(time()).toBe("4");
});
`,
  solution: `import { useEffect, useState } from "react";

type Props = { seconds?: number };

export default function App({ seconds = 10 }: Props) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const done = left === 0;

  useEffect(() => {
    if (!running || done) return;
    const id = setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [running, done]);

  function reset() {
    setRunning(false);
    setLeft(seconds);
  }

  return (
    <div>
      <span data-testid="time">{left}</span>
      {done && <p>끝</p>}
      <button onClick={() => setRunning(true)}>시작</button>
      <button onClick={() => setRunning(false)}>일시정지</button>
      <button onClick={reset}>리셋</button>
    </div>
  );
}
`,
};
