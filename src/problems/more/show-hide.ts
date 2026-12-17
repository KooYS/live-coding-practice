import type { Problem } from "../types";

const quick = `import { useState } from "react";

export default function App() {
  const [visible, setVisible] = useState(false);

  // Unmounted when hidden, not hidden with CSS: the requirement is that it is not on screen at all.
  return (
    <div>
      <button onClick={() => setVisible((value) => !value)}>{visible ? "숨기기" : "보이기"}</button>
      {visible && <p>비밀 내용입니다</p>}
    </div>
  );
}
`;

const practical = `import { useId, useState } from "react";

export default function App() {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div>
      {/* aria-expanded tells screen readers the state; aria-controls says which region it opens. */}
      <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((value) => !value)}>
        {open ? "숨기기" : "보이기"}
      </button>
      {/* The container always exists so aria-controls never points at nothing; only its content mounts. */}
      <div id={panelId}>{open && <p>비밀 내용입니다</p>}</div>
    </div>
  );
}
`;

const scalable = `import { useId, useState } from "react";

// Headless: state and ARIA wiring only. Accordions, dropdowns and "more" sections
// render their own markup and spread these props.
function useDisclosure(initialOpen = false) {
  const [open, setOpen] = useState(initialOpen);
  const panelId = useId();
  const toggle = () => setOpen((value) => !value);

  return {
    open,
    toggle,
    close: () => setOpen(false),
    buttonProps: { type: "button" as const, "aria-expanded": open, "aria-controls": panelId, onClick: toggle },
    panelProps: { id: panelId },
  };
}

export default function App() {
  const secret = useDisclosure();

  return (
    <div>
      <button {...secret.buttonProps}>{secret.open ? "숨기기" : "보이기"}</button>
      <div {...secret.panelProps}>{secret.open && <p>비밀 내용입니다</p>}</div>
    </div>
  );
}
`;

export const showHide: Problem = {
  id: "show-hide",
  title: "보이기와 숨기기",
  category: "상태와 리스트",
  minutes: 5,
  summary: "버튼으로 문단을 보였다 숨겼다 한다.",
  requirements: [
    '처음에는 "비밀 내용입니다" 문단이 화면에 없고, 버튼 글자는 "보이기" 다.',
    '버튼을 누르면 문단이 나타나고 버튼 글자가 "숨기기" 로 바뀐다.',
    "다시 누르면 문단이 사라지고 버튼 글자가 되돌아온다.",
  ],
  starter: `export default function App() {
  return (
    <div>
      <button>보이기</button>
      <p>비밀 내용입니다</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const button = () => screen.getByRole("button");
const secret = () => screen.queryByText("비밀 내용입니다");

test("처음에는 문단이 없다", () => {
  render(<App />);
  expect(secret()).toBeNull();
  expect(button().textContent).toBe("보이기");
});

test("누르면 문단이 나타나고 버튼 글자가 바뀐다", () => {
  render(<App />);
  fireEvent.click(button());
  expect(secret()).toBeTruthy();
  expect(button().textContent).toBe("숨기기");
});

test("다시 누르면 사라진다", () => {
  render(<App />);
  fireEvent.click(button());
  fireEvent.click(button());
  expect(secret()).toBeNull();
  expect(button().textContent).toBe("보이기");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "5분짜리 문제에서 요구사항을 바로 통과시킬 때.",
      points: [
        "state 는 불리언 하나다. 버튼 글자와 문단 표시는 이 값에서 계산한다.",
        "토글은 함수형 업데이트로 한다. 이전 값을 기준으로 뒤집어서 한 이벤트에서 여러 번 불려도 맞다.",
        "숨길 때는 조건부 렌더링으로 DOM 에서 뺀다. 요구사항이 '화면에 없다'이고 테스트도 DOM 을 본다.",
        "한계: 스크린리더는 이 버튼이 무엇을 여닫는지, 지금 열려 있는지 모른다. 면접에서는 'aria-expanded 와 aria-controls 를 붙이면 된다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "시간이 남았을 때, 또는 '접근성은 어떻게 챙기나요?'라는 질문이 나올 때.",
      points: [
        "aria-expanded 로 열림 상태를 알린다. 스크린리더는 '보이기, 버튼, 접힘'처럼 읽는다.",
        "aria-controls 로 여닫는 영역을 연결한다. 감싸는 div 는 항상 두고 안의 내용만 붙였다 뗀다. 연결 대상 id 가 사라지지 않게 하기 위해서다.",
        "id 는 useId 로 만든다. 같은 컴포넌트를 여러 번 써도 겹치지 않고, 서버 렌더링 결과와도 일치한다.",
        "type=\"button\" 을 적는다. 나중에 form 안에 들어가도 제출 버튼이 되지 않는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "아코디언, 드롭다운, '더 보기'처럼 여닫는 UI 가 여러 곳에 생길 때.",
      points: [
        "useDisclosure 훅은 상태와 ARIA 속성만 돌려주고 마크업은 쓰는 쪽이 정한다(headless). 버튼과 패널에 props 를 펼쳐 넣는다.",
        "aria-expanded, aria-controls, id 연결을 한 곳에서 만들어서 화면마다 빠뜨릴 일이 없다.",
        "close 를 함께 내보내서 바깥 클릭이나 Escape 로 닫는 기능을 쓰는 쪽에서 붙일 수 있다.",
        "지금 과한 이유: 버튼 하나, 문단 하나에 훅을 만들면 읽는 사람이 한 번 더 건너가야 한다.",
        "+ 로 바뀌는 조건: 같은 패턴이 세 곳 이상 생길 때. 포커스 관리, 바깥 클릭, 애니메이션까지 필요하면 Radix UI 의 Collapsible 같은 headless 라이브러리를 쓰는 편이 낫다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "조건부 렌더링 대신 display: none 이나 hidden 속성으로 숨기면 안 되나요?",
      answer:
        "둘 다 화면과 접근성 트리에서는 빠지지만 DOM 에는 남는다. 그래서 안쪽 컴포넌트의 state(입력값, 스크롤 위치)가 유지되고, 다시 열 때 마운트 비용이 없다. 대신 숨어 있는 동안에도 렌더와 이펙트가 돈다. 이 문제는 '화면에 없다'가 요구사항이고 테스트가 DOM 을 확인해서 조건부 렌더링이 맞다. 다시 열었을 때 입력값이 남아 있어야 하는 탭 같은 UI 라면 hidden 을 쓴다.",
    },
    {
      question: "버튼 글자가 바뀌는데 aria-expanded 가 꼭 필요한가요? aria-pressed 는요?",
      answer:
        "글자가 '보이기/숨기기'로 바뀌니 상태는 어느 정도 전달된다. 그래도 aria-expanded 가 있으면 스크린리더가 접힘/펼침을 일관된 방식으로 읽고, 여닫는 버튼이라는 것을 안다. aria-pressed 는 굵게, 음소거처럼 켜고 끄는 토글 버튼용이다. aria-pressed 를 쓸 때는 라벨을 바꾸면 안 된다. 라벨과 눌림 상태가 함께 바뀌면 '숨기기, 눌림'처럼 뜻이 꼬여 읽힌다.",
    },
    {
      question: "details 와 summary 를 쓰면 안 되나요?",
      answer:
        "JS 없이도 여닫기, 키보드 조작, 열림 상태 전달이 된다. 단순한 접기라면 실무에서 좋은 선택이다. 다만 닫혀 있어도 내용이 DOM 에 남고, 여닫는 요소가 button 이 아니라 summary 라서 이 문제의 요구사항과 테스트에 맞지 않는다. 글자를 바꾸거나 상태를 바깥에서 제어하려면 open 속성과 toggle 이벤트를 함께 다뤄야 한다.",
    },
    {
      question: "setVisible(!visible) 과 setVisible((v) => !v) 의 차이는?",
      answer:
        "클릭 한 번에 한 번 호출되면 결과가 같다. 차이는 같은 이벤트 안에서 두 번 호출할 때다. !visible 은 이번 렌더의 값을 쓰므로 두 번 불러도 한 번만 뒤집히고, 함수형은 대기 중인 최신 값을 받아 두 번 뒤집는다. 이전 값에 기대는 업데이트는 함수형으로 쓰는 편이 안전하다.",
    },
    {
      question: "열고 닫을 때 애니메이션을 넣으려면?",
      answer:
        "조건부 렌더링은 닫는 순간 DOM 에서 빠져서 닫힘 애니메이션을 보여 줄 수 없다. DOM 은 남겨 두고 높이나 opacity 를 CSS transition 으로 바꾼 뒤 끝나면 hidden 을 주거나, transitionend 에서 언마운트한다. 최신 브라우저는 transition-behavior: allow-discrete 로 display 전환에도 CSS 만으로 애니메이션을 건다. prefers-reduced-motion 이 켜져 있으면 애니메이션을 끈다.",
    },
  ],
};
