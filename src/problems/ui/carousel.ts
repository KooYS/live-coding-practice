import type { Problem } from "../types";

const quick = `import { useState } from "react";

const SLIDES = ["산", "바다", "숲", "사막"];

export default function App() {
  const [index, setIndex] = useState(0);
  // + length keeps the result positive: in JavaScript -1 % 4 is -1, not 3.
  const move = (step: number) =>
    setIndex((current) => (current + step + SLIDES.length) % SLIDES.length);

  return (
    <div>
      <p data-testid="slide">{SLIDES[index]}</p>
      <button onClick={() => move(-1)}>이전</button>
      <button onClick={() => move(1)}>다음</button>
      <div>
        {SLIDES.map((label, i) => (
          <button
            key={label}
            aria-label={i + 1 + "번 슬라이드"}
            aria-current={i === index}
            onClick={() => setIndex(i)}
          >
            {i === index ? "●" : "○"}
          </button>
        ))}
      </div>
    </div>
  );
}
`;

const practical = `import { useState } from "react";

const SLIDES = ["산", "바다", "숲", "사막"];

export default function App() {
  const [index, setIndex] = useState(0);
  const count = SLIDES.length;
  const move = (step: number) => setIndex((current) => (current + step + count) % count);

  return (
    // WAI-ARIA carousel: a labelled section that screen readers call a "carousel".
    <section aria-roledescription="carousel" aria-label="여행지">
      {/* polite: after a button press the new slide is read once, without interrupting. */}
      <div aria-live="polite">
        <div data-testid="slide" role="group" aria-roledescription="slide" aria-label={index + 1 + " / " + count}>
          {SLIDES[index]}
        </div>
      </div>
      <button type="button" onClick={() => move(-1)}>
        이전
      </button>
      <button type="button" onClick={() => move(1)}>
        다음
      </button>
      <div role="group" aria-label="슬라이드 선택">
        {SLIDES.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={i + 1 + "번 슬라이드"}
            // aria-current marks "the current one in a set"; aria-selected is not allowed on buttons.
            aria-current={i === index}
            onClick={() => setIndex(i)}
          >
            <span aria-hidden="true">{i === index ? "●" : "○"}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
`;

const scalable = `import { useEffect, useState } from "react";
import type { FocusEvent } from "react";

const SLIDES = ["산", "바다", "숲", "사막"];
const AUTOPLAY_MS = 5000;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Slide position plus autoplay that stops whenever the user might be reading or acting.
function useCarousel(count: number, autoplayMs: number) {
  const [index, setIndex] = useState(0);
  // Three separate reasons to stop: an explicit pause (kept), hover and focus (temporary).
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const playing = !paused && !hovered && !focused;

  // Keyed on index: any move, manual or automatic, restarts the full wait for the next one.
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), autoplayMs);
    return () => clearTimeout(id);
  }, [playing, index, count, autoplayMs]);

  return {
    index,
    playing,
    paused,
    move: (step: number) => setIndex((current) => (current + step + count) % count),
    goTo: setIndex,
    togglePaused: () => setPaused((value) => !value),
    rootProps: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      // Moving focus between buttons inside the carousel is not leaving it.
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
    },
  };
}

export default function App() {
  const carousel = useCarousel(SLIDES.length, AUTOPLAY_MS);
  const { index } = carousel;

  return (
    <section aria-roledescription="carousel" aria-label="여행지" {...carousel.rootProps}>
      {/* WCAG 2.2.2: content that moves by itself needs a way to stop it. First in Tab order. */}
      <button type="button" onClick={carousel.togglePaused}>
        {carousel.paused ? "자동 재생 시작" : "자동 재생 멈춤"}
      </button>
      {/* Announcing every automatic change would talk over the user; only announce manual ones. */}
      <div aria-live={carousel.playing ? "off" : "polite"}>
        <div
          data-testid="slide"
          role="group"
          aria-roledescription="slide"
          aria-label={index + 1 + " / " + SLIDES.length}
        >
          {SLIDES[index]}
        </div>
      </div>
      <button type="button" onClick={() => carousel.move(-1)}>
        이전
      </button>
      <button type="button" onClick={() => carousel.move(1)}>
        다음
      </button>
      <div role="group" aria-label="슬라이드 선택">
        {SLIDES.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={i + 1 + "번 슬라이드"}
            aria-current={i === index}
            onClick={() => carousel.goTo(i)}
          >
            <span aria-hidden="true">{i === index ? "●" : "○"}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
`;

export const carousel: Problem = {
  id: "carousel",
  title: "캐러셀",
  category: "UI 컴포넌트",
  minutes: 10,
  summary: "이전과 다음 버튼, 점 버튼으로 슬라이드를 넘기는 캐러셀을 만든다.",
  requirements: [
    'data-testid="slide" 요소에 현재 슬라이드의 글자를 보여 준다. 처음은 첫 번째다.',
    '"다음" 을 누르면 다음 슬라이드로, "이전" 을 누르면 이전 슬라이드로 간다.',
    "마지막에서 다음을 누르면 처음으로, 처음에서 이전을 누르면 마지막으로 간다.",
    '슬라이드마다 점 버튼이 있고 aria-label 은 "1번 슬라이드" 형식이다. 누르면 그 슬라이드로 간다.',
    '현재 슬라이드의 점 버튼만 aria-current 가 "true" 이고 나머지는 "false" 다.',
  ],
  starter: `const SLIDES = ["산", "바다", "숲", "사막"];

export default function App() {
  return (
    <div>
      <p data-testid="slide">{SLIDES[0]}</p>
      <button>이전</button>
      <button>다음</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const slide = () => screen.getByTestId("slide").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const current = () =>
  [1, 2, 3, 4].map((n) =>
    screen.getByRole("button", { name: n + "번 슬라이드" }).getAttribute("aria-current")
  );

test("처음에는 첫 번째 슬라이드다", () => {
  render(<App />);
  expect(slide()).toBe("산");
  expect(current()).toEqual(["true", "false", "false", "false"]);
});

test("다음과 이전으로 넘긴다", () => {
  render(<App />);
  click("다음");
  expect(slide()).toBe("바다");
  click("다음");
  expect(slide()).toBe("숲");
  click("이전");
  expect(slide()).toBe("바다");
});

test("처음에서 이전을 누르면 마지막으로 간다", () => {
  render(<App />);
  click("이전");
  expect(slide()).toBe("사막");
});

test("마지막에서 다음을 누르면 처음으로 간다", () => {
  render(<App />);
  click("다음");
  click("다음");
  click("다음");
  click("다음");
  expect(slide()).toBe("산");
});

test("점 버튼을 누르면 그 슬라이드로 간다", () => {
  render(<App />);
  click("3번 슬라이드");
  expect(slide()).toBe("숲");
  expect(current()).toEqual(["false", "false", "true", "false"]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "10분 안에 이전/다음, 양 끝 순환, 점 버튼을 통과시켜야 할 때.",
      points: [
        "state 는 현재 index 하나다. 보이는 글자와 점 버튼의 aria-current 는 모두 index 에서 계산한다.",
        "(current + step + length) % length 로 양 끝을 순환한다. JavaScript 의 % 는 음수를 그대로 남겨서 -1 % 4 가 -1 이 되므로 length 를 먼저 더한다.",
        "이전/다음은 업데이터로 바꾼다. 빠르게 두 번 눌러도 두 칸 움직인다.",
        "빠진 것: 슬라이드 변경 안내(aria-live)와 캐러셀 자체의 이름. 말로 덧붙인다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "메인 배너처럼 실제로 쓰일 캐러셀이고, 스크린리더 사용자가 무엇이 바뀌었는지 알아야 할 때.",
      points: [
        "WAI-ARIA 캐러셀 패턴대로 section 에 aria-roledescription=\"carousel\" 과 이름을 주고, 슬라이드는 '1 / 4' 이름의 group 으로 만든다.",
        "슬라이드를 aria-live=\"polite\" 영역 안에 둔다. 이전/다음을 누르면 새 슬라이드를 한 번 읽어 준다. 사용자가 직접 넘길 때만 바뀌므로 polite 가 맞다.",
        "점 버튼은 role=\"group\" 으로 묶어 이름을 주고, ●/○ 문자는 aria-hidden 으로 숨긴다. 이름은 aria-label, 상태는 aria-current 가 맡는다.",
        "모든 버튼에 type=\"button\" 을 붙인다. form 안에 놓여도 제출되지 않는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "기획에서 자동 재생을 요구할 때. 자동으로 움직이는 순간 접근성 요구사항이 크게 늘어난다.",
      points: [
        "useCarousel 훅이 위치와 자동 재생을 맡는다. 화면은 index, move, goTo 와 루트에 펼칠 이벤트만 받는다.",
        "멈춤 버튼을 맨 앞에 둔다(WCAG 2.2.2). 마우스를 올리거나 포커스가 안에 있으면 잠시 멈추고, 사용자가 누른 멈춤은 계속 유지한다. 세 이유를 state 셋으로 나눠서 서로 덮어쓰지 않는다.",
        "자동 재생 중에는 aria-live 를 off 로 둔다. 5초마다 읽어 주면 사용자가 다른 걸 읽는 중에 끼어든다. 운영체제의 '동작 줄이기' 설정이 켜져 있으면 멈춘 상태로 시작한다.",
        "지금 과한 이유: 요구사항에 자동 재생이 없다. 넣지 않는 게 가장 접근성 좋은 캐러셀이다.",
        "+ 로 바뀌는 조건: 자동 재생, 스와이프, 여러 장 보이기가 요구될 때. 스와이프와 무한 루프까지 가면 Embla Carousel 처럼 검증된 라이브러리를 쓰고, 위 접근성 항목을 체크리스트로 확인한다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "점 버튼에 aria-selected 나 aria-pressed 가 아니라 aria-current 를 쓴 이유는?",
      answer:
        "aria-selected 는 tab, option, gridcell 같은 역할에만 허용되고 button 에는 쓸 수 없다. aria-pressed 는 '눌린 토글'이라는 뜻이라, 스크린리더가 점 네 개를 토글 버튼으로 읽어 하나를 다시 누르면 꺼질 것처럼 들린다. aria-current=\"true\" 는 '묶음 중 지금 것'이라는 뜻이라 딱 맞다. 점 버튼을 탭 목록처럼 만들고 싶다면 role=\"tab\" 과 aria-selected 를 쓰는 탭형 캐러셀 패턴도 있다.",
    },
    {
      question: "왜 (index + step + length) % length 인가요? if 문으로 처리하면요?",
      answer:
        "if (next < 0) next = length - 1; if (next >= length) next = 0 도 맞다. 한 칸씩만 움직이면 둘 다 같다. 나머지 연산은 step 이 2 이상이어도 맞고 한 줄이라 쓴다. length 를 더하는 이유는 JavaScript 의 % 가 수학의 mod 가 아니라 나머지라서 부호를 앞 숫자에서 따오기 때문이다. step 이 -length 보다 작아질 수 있으면 ((n % len) + len) % len 으로 쓴다.",
    },
    {
      question: "자동 재생을 넣을 때 접근성에서 꼭 지켜야 할 것은?",
      answer:
        "5초 넘게 스스로 움직이는 콘텐츠는 멈추는 수단이 있어야 한다(WCAG 2.2.2). 멈춤 버튼을 캐러셀 앞쪽에 두고, 마우스를 올리거나 키보드 포커스가 안에 들어오면 멈춘다. 자동으로 바뀔 때는 aria-live 를 off 로 해서 읽어 주지 않고, 사용자가 직접 넘길 때만 polite 로 읽는다. prefers-reduced-motion 이 켜져 있으면 자동 재생을 끈다.",
    },
    {
      question: "슬라이드를 하나만 그리지 않고 전부 그린 뒤 translateX 로 옮기면 어떤가요?",
      answer:
        "슬라이드 애니메이션과 스와이프, 이미지 미리 로딩에는 그 방식이 필요하다. 대신 화면 밖 슬라이드에 링크나 버튼이 있으면 Tab 이 보이지 않는 곳으로 들어가므로, 현재 것이 아닌 슬라이드에 inert(또는 aria-hidden 과 tabIndex 정리)를 줘야 한다. 이 문제는 data-testid=\"slide\" 하나에 현재 글자를 보여 주는 계약이라 하나만 그렸다. CSS scroll-snap 으로 가로 스크롤을 만들고 버튼은 scrollIntoView 만 부르는 방법도 있다.",
    },
    {
      question: "점 버튼의 key 를 index 가 아니라 슬라이드 글자로 한 이유는?",
      answer:
        "SLIDES 가 고정이면 index 도 문제는 없다. 하지만 슬라이드가 서버에서 오고 순서가 바뀌면 index key 는 다른 슬라이드의 버튼을 재사용한다. 슬라이드를 식별하는 값이 key 여야 한다. 다만 글자는 겹칠 수 있으므로 실데이터는 id 를 쓴다. 이 데이터는 글자가 유일해서 글자를 썼다.",
    },
  ],
};
