import type { Problem } from "../types";

const quick = `import { useState } from "react";

const ITEMS = ["HTML", "CSS", "JavaScript", "React"];

function List({ name, items, checked, onToggle }: {
  name: string;
  items: string[];
  checked: string[];
  onToggle: (item: string) => void;
}) {
  return (
    <section aria-label={name}>
      <ul>
        {items.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={checked.includes(item)} onChange={() => onToggle(item)} /> {item}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  const [left, setLeft] = useState(ITEMS);
  const [right, setRight] = useState<string[]>([]);
  // One checked list for both sides; each side's picks are derived by filtering.
  const [checked, setChecked] = useState<string[]>([]);

  // Filtering the list (not the checked array) keeps the moved items in list order.
  const leftChecked = left.filter((item) => checked.includes(item));
  const rightChecked = right.filter((item) => checked.includes(item));

  function toggle(item: string) {
    setChecked((prev) => (prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]));
  }

  function moveRight() {
    setLeft(left.filter((item) => !leftChecked.includes(item)));
    setRight([...right, ...leftChecked]);
    setChecked(checked.filter((item) => !leftChecked.includes(item)));
  }

  function moveLeft() {
    setRight(right.filter((item) => !rightChecked.includes(item)));
    setLeft([...left, ...rightChecked]);
    setChecked(checked.filter((item) => !rightChecked.includes(item)));
  }

  return (
    <div style={{ display: "flex", gap: 16 }}>
      <List name="왼쪽" items={left} checked={checked} onToggle={toggle} />
      <div>
        <button disabled={leftChecked.length === 0} onClick={moveRight}>
          오른쪽으로 이동
        </button>
        <button disabled={rightChecked.length === 0} onClick={moveLeft}>
          왼쪽으로 이동
        </button>
      </div>
      <List name="오른쪽" items={right} checked={checked} onToggle={toggle} />
    </div>
  );
}
`;

const practical = `import { useRef, useState } from "react";
import { flushSync } from "react-dom";

const ITEMS = ["HTML", "CSS", "JavaScript", "React"];

type Side = "left" | "right";
// One array with a side per item: an item can never be in both lists, or in neither.
type Item = { id: string; side: Side };

const LABEL: Record<Side, string> = { left: "왼쪽", right: "오른쪽" };

type ListProps = {
  side: Side;
  items: Item[];
  checked: Set<string>;
  onToggle: (id: string) => void;
  register: (id: string, el: HTMLInputElement) => () => void;
};

function List({ side, items, checked, onToggle, register }: ListProps) {
  return (
    <section aria-label={LABEL[side]}>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <label>
              <input
                ref={(el) => (el ? register(item.id, el) : undefined)}
                type="checkbox"
                checked={checked.has(item.id)}
                onChange={() => onToggle(item.id)}
              />{" "}
              {item.id}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  const [items, setItems] = useState<Item[]>(() => ITEMS.map((id) => ({ id, side: "left" })));
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState("");
  const inputs = useRef(new Map<string, HTMLInputElement>());

  const on = (side: Side) => items.filter((item) => item.side === side);
  const picked = (side: Side) => on(side).filter((item) => checked.has(item.id)).map((item) => item.id);
  const leftPicked = picked("left");
  const rightPicked = picked("right");

  function register(id: string, el: HTMLInputElement) {
    inputs.current.set(id, el);
    return () => {
      inputs.current.delete(id);
    };
  }

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function move(ids: string[], to: Side) {
    if (ids.length === 0) return;
    const moving = new Set(ids);
    flushSync(() => {
      // Moved items go to the end, in their current order.
      setItems((prev) => [
        ...prev.filter((item) => !moving.has(item.id)),
        ...prev.filter((item) => moving.has(item.id)).map((item) => ({ ...item, side: to })),
      ]);
      setChecked((prev) => new Set([...prev].filter((id) => !moving.has(id))));
      setMessage(ids.length + "개 항목을 " + LABEL[to] + "으로 옮겼습니다");
    });
    // The pressed button is now disabled, which drops focus; follow the first moved item.
    inputs.current.get(ids[0])?.focus();
  }

  return (
    <div style={{ display: "flex", gap: 16 }}>
      <List side="left" items={on("left")} checked={checked} onToggle={toggle} register={register} />
      <div>
        <button type="button" disabled={leftPicked.length === 0} onClick={() => move(leftPicked, "right")}>
          오른쪽으로 이동
        </button>
        <button type="button" disabled={rightPicked.length === 0} onClick={() => move(rightPicked, "left")}>
          왼쪽으로 이동
        </button>
        <p role="status">{message}</p>
      </div>
      <List side="right" items={on("right")} checked={checked} onToggle={toggle} register={register} />
    </div>
  );
}
`;

export const transferList: Problem = {
  id: "transfer-list",
  title: "트랜스퍼 리스트",
  category: "상태와 리스트",
  minutes: 20,
  summary: "체크한 항목을 왼쪽 목록과 오른쪽 목록 사이로 옮기는 트랜스퍼 리스트를 만든다.",
  requirements: [
    '목록 두 개는 aria-label 이 "왼쪽", "오른쪽" 인 <section> 이다. 처음에는 왼쪽에 ITEMS 전부, 오른쪽은 비어 있다.',
    "항목마다 <label> 로 이름이 붙은 체크박스를 보여 준다.",
    '"오른쪽으로 이동" 버튼은 왼쪽에서 체크한 항목을, "왼쪽으로 이동" 버튼은 오른쪽에서 체크한 항목을 반대편 목록 끝에 옮긴다. 옮긴 항목들은 원래 순서를 지킨다.',
    "옮겨진 항목은 체크가 풀린 상태다.",
    "옮길 항목이 하나도 체크되지 않았으면 그 방향 버튼은 disabled 다.",
  ],
  starter: `const ITEMS = ["HTML", "CSS", "JavaScript", "React"];

export default function App() {
  return (
    <div style={{ display: "flex", gap: 16 }}>
      <section aria-label="왼쪽">
        <ul>
          {ITEMS.map((item) => (
            <li key={item}>
              <label>
                <input type="checkbox" /> {item}
              </label>
            </li>
          ))}
        </ul>
      </section>
      <div>
        <button>오른쪽으로 이동</button>
        <button>왼쪽으로 이동</button>
      </div>
      <section aria-label="오른쪽">
        <ul></ul>
      </section>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const list = (name: string) =>
  within(screen.getByRole("region", { name }))
    .queryAllByRole("checkbox")
    .map((box) => (box.closest("label")!.textContent || "").trim());
const box = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const toRight = () => screen.getByRole("button", { name: "오른쪽으로 이동" }) as HTMLButtonElement;
const toLeft = () => screen.getByRole("button", { name: "왼쪽으로 이동" }) as HTMLButtonElement;

test("처음에는 왼쪽에 전부 있고 두 버튼 모두 disabled 다", () => {
  render(<App />);
  expect(list("왼쪽")).toEqual(["HTML", "CSS", "JavaScript", "React"]);
  expect(list("오른쪽")).toEqual([]);
  expect(toRight().disabled).toBe(true);
  expect(toLeft().disabled).toBe(true);
});

test("체크한 항목만 오른쪽으로 옮기고, 체크는 풀린다", () => {
  render(<App />);
  fireEvent.click(box("React"));
  fireEvent.click(box("CSS"));
  expect(toRight().disabled).toBe(false);
  fireEvent.click(toRight());
  expect(list("왼쪽")).toEqual(["HTML", "JavaScript"]);
  expect(list("오른쪽")).toEqual(["CSS", "React"]);
  expect(box("CSS").checked).toBe(false);
  expect(toRight().disabled).toBe(true);
});

test("왼쪽으로 옮기면 왼쪽 목록 끝에 붙는다", () => {
  render(<App />);
  fireEvent.click(box("HTML"));
  fireEvent.click(toRight());
  fireEvent.click(box("HTML"));
  expect(toLeft().disabled).toBe(false);
  fireEvent.click(toLeft());
  expect(list("왼쪽")).toEqual(["CSS", "JavaScript", "React", "HTML"]);
  expect(list("오른쪽")).toEqual([]);
});

test("한쪽 체크는 다른 방향 버튼에 영향을 주지 않는다", () => {
  render(<App />);
  fireEvent.click(box("HTML"));
  fireEvent.click(toRight());
  fireEvent.click(box("CSS"));
  expect(toLeft().disabled).toBe(true);
  fireEvent.click(toLeft());
  expect(list("오른쪽")).toEqual(["HTML"]);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "20분 안에 양방향 이동, 체크 해제, 버튼 비활성화를 통과시켜야 할 때.",
      points: [
        "왼쪽, 오른쪽 목록과 체크된 항목을 state 로 둔다. 체크는 하나의 배열이고, 방향별로 고른 항목은 각 목록을 거르는 계산으로 만든다.",
        "체크 배열이 아니라 목록을 기준으로 거른다. 그래서 옮긴 항목은 체크한 순서가 아니라 원래 목록 순서대로 붙는다.",
        "옮긴 항목만 체크에서 빼서, 반대편에서 체크해 둔 항목은 그대로 남는다.",
        "목록 하나를 그리는 List 컴포넌트를 양쪽에 같이 쓴다.",
        "빠진 것: 이동 뒤 포커스. 누른 버튼이 바로 disabled 가 되어 포커스가 빠진다. 면접에서는 '옮긴 항목으로 포커스를 따라가게 한다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 면접관이 상태 모양이나 키보드 사용자를 물을 때.",
      points: [
        "항목마다 side 를 갖는 배열 하나로 둔다. 배열 두 개를 함께 고치다 하나를 빠뜨리면 항목이 양쪽에 생기거나 사라지는데, 이 모양에서는 그런 상태를 만들 수 없다.",
        "체크는 id 의 Set 이다. 있는지 확인이 O(1) 이고, 옮긴 항목은 함수형 업데이트로 빼낸다.",
        "옮기고 나면 누른 버튼이 disabled 가 되어 포커스가 빠진다. flushSync 로 DOM 을 먼저 바꾼 뒤 옮겨진 첫 항목의 체크박스로 포커스를 옮긴다.",
        "'2개 항목을 오른쪽으로 옮겼습니다'를 role=\"status\" 로 알린다. 체크박스 하나만 보는 스크린리더 사용자도 무엇이 옮겨졌는지 안다.",
        "체크박스는 ref 콜백으로 Map 에 등록하고, 돌려준 정리 함수로 지운다. 여기서는 항목 이름이 고유한 상수라 id 로 쓰고, 서버 데이터라면 서버 id 를 쓴다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "left, right 배열 두 개 대신 항목마다 side 를 둔 이유는?",
      answer:
        "한 번의 이동이 두 배열을 함께 바꿔야 해서다. 두 배열을 따로 고치면 한쪽만 바뀐 중간 상태나, 같은 항목이 양쪽에 있는 상태가 코드상 가능해진다. 항목마다 side 를 두면 '어디에 있는가'가 값 하나라서 그런 상태를 표현할 수 없고, 이동도 setItems 한 번이다. 대신 목록을 그릴 때 side 로 거르는 계산이 생긴다.",
    },
    {
      question: "체크 상태를 각 List 컴포넌트 안에 두면 안 되나요?",
      answer:
        "이동 버튼이 그 값을 알아야 해서 안 된다. 버튼의 disabled 와 옮길 항목은 어느 쪽에서 무엇이 체크됐는지로 정해지는데, 버튼은 List 밖에 있다. 그래서 체크를 두 List 의 공통 부모인 App 으로 올리고 List 에는 값과 onToggle 만 내려 준다. List 는 상태 없이 받은 대로 그리기만 해서 재사용하기도 쉽다.",
    },
    {
      question: "옮긴 뒤 포커스를 왜 직접 옮기나요?",
      answer:
        "누른 '오른쪽으로 이동' 버튼은 옮길 항목이 없어져 곧바로 disabled 가 된다. 포커스가 있던 요소가 비활성화되면 포커스가 body 로 떨어져서, 키보드 사용자는 어디서부터 다시 시작할지 잃는다. 옮겨진 첫 항목으로 포커스를 보내면 결과를 바로 확인하고 이어서 작업할 수 있다. 버튼에 그대로 두고 싶다면 disabled 대신 aria-disabled 를 쓰는 방법도 있다.",
    },
    {
      question: "항목이 수천 개라면 무엇이 느려지나요?",
      answer:
        "시간 안에 답안은 체크 확인에 배열 includes 를 써서, 항목 n 개와 체크 m 개면 거를 때마다 O(n·m) 이다. Set 으로 바꾸면 O(n) 이 된다. 그다음은 DOM 이 문제라서, 목록마다 검색 필터를 두고 보이는 항목만 그리는 가상화를 쓴다. 수천 개를 하나씩 체크하기는 어려우니 목록별 '전체 선택'도 함께 붙인다.",
    },
  ],
};
