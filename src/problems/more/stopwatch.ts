import type { Problem } from "../types";

export const stopwatch: Problem = {
  id: "stopwatch",
  title: "스톱워치",
  category: "이펙트와 비동기",
  minutes: 20,
  summary: "0.1초 단위로 올라가고 랩 기록을 남기는 스톱워치를 만든다.",
  requirements: [
    'data-testid="time" 요소에 지난 시간을 초 단위, 소수 첫째 자리까지 보여 준다. 처음은 "0.0" 이다.',
    '"시작" 을 누르면 setInterval 로 0.1초마다 값이 올라간다. 여러 번 눌러도 빨라지지 않는다.',
    '"정지" 를 누르면 멈추고, "시작" 을 다시 누르면 이어서 올라간다.',
    '"랩" 을 누르면 그때의 시간을 li 로 목록 끝에 추가한다.',
    '"리셋" 을 누르면 멈추고, 시간은 "0.0" 으로, 랩 목록은 빈 목록으로 돌아간다.',
  ],
  starter: `export default function App() {
  return (
    <div>
      <p data-testid="time">0.0</p>
      <button>시작</button>
      <button>정지</button>
      <button>랩</button>
      <button>리셋</button>
      <ol></ol>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, act } from "@testing-library/react";
import { test, expect, useFakeTimers, advanceTimers } from "./lcp";
import App from "./App";

const time = () => screen.getByTestId("time").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const laps = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

// 가짜 시계를 0.1초씩 나눠 돌린다.
function pass(ms: number) {
  for (let i = 0; i < ms / 100; i++) act(() => advanceTimers(100));
}

test("처음에는 0.0 이고 저절로 올라가지 않는다", () => {
  useFakeTimers();
  render(<App />);
  expect(time()).toBe("0.0");
  pass(500);
  expect(time()).toBe("0.0");
});

test("시작하면 0.1초 단위로 올라간다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(300);
  expect(time()).toBe("0.3");
  pass(1200);
  expect(time()).toBe("1.5");
});

test("정지하면 멈추고 시작하면 이어서 올라간다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(1500);
  click("정지");
  pass(1000);
  expect(time()).toBe("1.5");
  click("시작");
  pass(500);
  expect(time()).toBe("2.0");
});

test("시작을 여러 번 눌러도 빨라지지 않는다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  click("시작");
  pass(1000);
  expect(time()).toBe("1.0");
});

test("랩을 누르면 그때의 시간을 차례로 기록한다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(1500);
  click("랩");
  pass(500);
  click("랩");
  expect(laps()).toEqual(["1.5", "2.0"]);
});

test("리셋하면 모두 처음으로 돌아가고 멈춘다", () => {
  useFakeTimers();
  render(<App />);
  click("시작");
  pass(700);
  click("랩");
  click("리셋");
  expect(time()).toBe("0.0");
  expect(laps()).toHaveLength(0);
  pass(500);
  expect(time()).toBe("0.0");
});
`,
  solution: `import { useEffect, useRef, useState } from "react";

export default function App() {
  const [elapsed, setElapsed] = useState(0); // ms
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);
  // Time comes from the clock, not from counting ticks: intervals run late in
  // background tabs or on a busy main thread, and the drift would add up.
  const startedAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt.current), 100);
    return () => clearInterval(id);
  }, [running]);

  const time = (Math.floor(elapsed / 100) / 10).toFixed(1);

  function start() {
    if (running) return;
    // Resume from where it stopped.
    startedAt.current = Date.now() - elapsed;
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
  }

  return (
    <div>
      <p data-testid="time">{time}</p>
      <button onClick={start}>시작</button>
      <button onClick={() => setRunning(false)}>정지</button>
      <button onClick={() => setLaps((list) => [...list, time])}>랩</button>
      <button onClick={reset}>리셋</button>
      <ol>
        {laps.map((lap, index) => (
          <li key={index}>{lap}</li>
        ))}
      </ol>
    </div>
  );
}
`,
};
