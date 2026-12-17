import type { Problem } from "../types";

const quick = `import { useEffect, useRef, useState } from "react";

const ITEMS = ["사과", "바나나", "체리"];

export default function App() {
  const [checked, setChecked] = useState<string[]>([]);
  const allRef = useRef<HTMLInputElement>(null);
  // Both are derived from the one list of checked items.
  const allChecked = checked.length === ITEMS.length;
  const some = checked.length > 0 && !allChecked;

  // indeterminate is a DOM property with no HTML attribute, so React cannot set it from JSX.
  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = some;
  }, [some]);

  function toggle(item: string) {
    setChecked((prev) => (prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]));
  }

  return (
    <div>
      <label>
        <input
          ref={allRef}
          type="checkbox"
          checked={allChecked}
          onChange={() => setChecked(allChecked ? [] : ITEMS)}
        />{" "}
        전체 선택
      </label>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /> {item}
            </label>
          </li>
        ))}
      </ul>
      <p>{checked.length}개 선택됨</p>
    </div>
  );
}
`;

const practical = `import { useLayoutEffect, useRef, useState } from "react";

const ITEMS = ["사과", "바나나", "체리"];

export default function App() {
  // A Set of ids: lookups are O(1) and the order of clicks does not matter.
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const allRef = useRef<HTMLInputElement>(null);
  // Count only ids that are still in the list, so a removed item cannot stay "selected".
  const count = ITEMS.filter((item) => selected.has(item)).length;
  const allChecked = ITEMS.length > 0 && count === ITEMS.length;
  const some = count > 0 && !allChecked;

  // Layout effect: runs before paint for every kind of update, so the box never shows
  // a frame without its dash (for example when the selection comes from a server).
  useLayoutEffect(() => {
    if (allRef.current) allRef.current.indeterminate = some;
  }, [some]);

  function toggle(item: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => (ITEMS.every((item) => prev.has(item)) ? new Set() : new Set(ITEMS)));
  }

  return (
    <div>
      <label>
        <input ref={allRef} type="checkbox" checked={allChecked} onChange={toggleAll} /> 전체 선택
      </label>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={selected.has(item)} onChange={() => toggle(item)} /> {item}
            </label>
          </li>
        ))}
      </ul>
      {/* Screen readers announce the new count after each change. */}
      <p aria-live="polite">{count}개 선택됨</p>
    </div>
  );
}
`;

const scalable = `import { useId, useLayoutEffect, useRef, useState } from "react";

const ITEMS = ["사과", "바나나", "체리"];

// Selection logic for any list of ids: table rows, mails, cart items.
function useSelection<Id>(ids: Id[]) {
  const [selected, setSelected] = useState<Set<Id>>(() => new Set());
  const count = ids.filter((id) => selected.has(id)).length;
  const all = ids.length > 0 && count === ids.length;
  return {
    count,
    all,
    some: count > 0 && !all,
    isSelected: (id: Id) => selected.has(id),
    toggle: (id: Id) =>
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    toggleAll: () => setSelected((prev) => (ids.every((id) => prev.has(id)) ? new Set() : new Set(ids))),
  };
}

type CheckboxProps = Omit<React.ComponentProps<"input">, "type" | "ref"> & { indeterminate: boolean };

// The ref and layout effect live here once, instead of in every screen with a select-all box.
function Checkbox({ indeterminate, ...props }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input {...props} ref={ref} type="checkbox" />;
}

export default function App() {
  const selection = useSelection(ITEMS);
  // htmlFor makes the link explicit; linters cannot see an input inside a custom component.
  const allId = useId();

  return (
    <div>
      <label htmlFor={allId}>
        <Checkbox id={allId} indeterminate={selection.some} checked={selection.all} onChange={selection.toggleAll} />{" "}
        전체 선택
      </label>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={selection.isSelected(item)} onChange={() => selection.toggle(item)} />{" "}
              {item}
            </label>
          </li>
        ))}
      </ul>
      <p aria-live="polite">{selection.count}개 선택됨</p>
    </div>
  );
}
`;

export const selectAll: Problem = {
  id: "select-all",
  title: "전체 선택 체크박스",
  category: "상태와 리스트",
  minutes: 15,
  summary: "전체 선택 체크박스와 개별 체크박스를 연동하고, 일부만 골랐을 때 indeterminate 를 보여 준다.",
  requirements: [
    'ITEMS 마다 <label> 로 이름이 붙은 체크박스를 보여 준다. 맨 위에는 "전체 선택" 체크박스가 있다.',
    '"전체 선택" 을 누르면 모두 체크되고, 모두 체크된 상태에서 누르면 모두 해제된다.',
    '일부만 체크되었을 때 "전체 선택" 을 누르면 모두 체크된다.',
    '"전체 선택" 은 모두 체크되었을 때만 checked 이고, 일부만 체크되었을 때 indeterminate 가 true 다. (indeterminate 는 HTML 속성이 아니라 DOM 프로퍼티라 ref 로 설정해야 한다.)',
    '<p> 에 "N개 선택됨" 을 보여 준다.',
  ],
  starter: `const ITEMS = ["사과", "바나나", "체리"];

export default function App() {
  return (
    <div>
      <label>
        <input type="checkbox" /> 전체 선택
      </label>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>
            <label>
              <input type="checkbox" /> {item}
            </label>
          </li>
        ))}
      </ul>
      <p>0개 선택됨</p>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const box = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const all = () => box("전체 선택");
const items = () => ["사과", "바나나", "체리"].map((name) => box(name).checked);

test("처음에는 아무것도 선택되지 않았다", () => {
  render(<App />);
  expect(items()).toEqual([false, false, false]);
  expect(all().checked).toBe(false);
  expect(all().indeterminate).toBe(false);
  expect(screen.getByText("0개 선택됨")).toBeTruthy();
});

test("전체 선택을 누르면 모두 체크되고, 다시 누르면 모두 해제된다", () => {
  render(<App />);
  fireEvent.click(all());
  expect(items()).toEqual([true, true, true]);
  expect(all().checked).toBe(true);
  expect(screen.getByText("3개 선택됨")).toBeTruthy();
  fireEvent.click(all());
  expect(items()).toEqual([false, false, false]);
  expect(all().checked).toBe(false);
});

test("일부만 체크하면 indeterminate 가 된다", () => {
  render(<App />);
  fireEvent.click(box("바나나"));
  expect(items()).toEqual([false, true, false]);
  expect(all().checked).toBe(false);
  expect(all().indeterminate).toBe(true);
  expect(screen.getByText("1개 선택됨")).toBeTruthy();
});

test("일부만 체크된 상태에서 전체 선택을 누르면 모두 체크된다", () => {
  render(<App />);
  fireEvent.click(box("사과"));
  fireEvent.click(all());
  expect(items()).toEqual([true, true, true]);
  expect(all().indeterminate).toBe(false);
});

test("하나씩 모두 체크하면 전체 선택도 체크된다", () => {
  render(<App />);
  fireEvent.click(box("사과"));
  fireEvent.click(box("바나나"));
  fireEvent.click(box("체리"));
  expect(all().checked).toBe(true);
  expect(all().indeterminate).toBe(false);
  fireEvent.click(box("체리"));
  expect(all().checked).toBe(false);
  expect(all().indeterminate).toBe(true);
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 전체 선택, 해제, indeterminate 를 통과시켜야 할 때.",
      points: [
        "상태는 체크된 항목 배열 하나다. '전체 체크'와 '일부 체크'는 그 길이에서 계산한다. 전체 선택 체크박스의 상태를 따로 두면 개별 체크와 어긋난다.",
        "indeterminate 는 HTML 속성이 없는 DOM 프로퍼티라서 JSX 로 줄 수 없다. ref 로 잡고 이펙트에서 설정한다.",
        "일부만 체크된 상태에서 전체 선택을 누르면 allChecked 가 false 이므로 전부 체크된다. 요구사항 그대로다.",
        "빠진 것: 목록이 바뀌는 경우. ITEMS 에서 빠진 항목이 checked 에 남으면 개수가 틀린다. 면접에서는 'ITEMS 기준으로 세면 된다'고 말한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 동작을 끝내고 시간이 남았을 때, 또는 목록이 서버에서 오고 바뀔 수 있다는 말이 나올 때.",
      points: [
        "선택은 id 의 Set 으로 둔다. 있는지 확인이 O(1) 이고, 개수는 지금 ITEMS 에 있는 것만 센다. 목록에서 빠진 항목이 선택된 채로 남지 않는다.",
        "ITEMS 가 비어 있으면 '전체 체크'가 되지 않게 막는다. 0 === 0 이라 그냥 두면 빈 목록에서 전체 선택이 체크된 채로 보인다.",
        "indeterminate 는 useLayoutEffect 로 칠하기 전에 설정한다. 서버에서 받은 선택처럼 클릭이 아닌 업데이트에서도 대시가 없는 프레임이 보이지 않는다.",
        "모든 변경은 함수형 업데이트다. 전체 선택도 클릭 시점 값이 아니라 최신 선택을 보고 정한다.",
        "선택 개수에 aria-live 를 붙여 스크린리더가 바뀐 개수를 읽는다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "표, 메일함, 장바구니처럼 전체 선택이 여러 화면에 있고 동작을 똑같이 맞춰야 할 때.",
      points: [
        "useSelection 훅이 선택 상태와 전체/일부 계산, 토글을 맡는다. 화면은 id 목록만 넘긴다.",
        "indeterminate 를 다루는 ref 와 layout effect 는 Checkbox 컴포넌트 안에 한 번만 둔다. 화면마다 ref 를 다시 쓸 필요가 없다.",
        "Checkbox 는 나머지 input 속성을 그대로 넘겨서, label 로 감싸거나 aria 속성을 다는 방식은 보통 input 과 같다.",
        "지금 과한 이유: 체크박스 묶음이 하나뿐이면 훅과 컴포넌트로 나눈 만큼 따라 읽을 곳만 늘어난다.",
        "+ 로 바뀌는 조건: 같은 동작이 두 화면 이상에 있을 때. 표 전체를 다룬다면 TanStack Table 의 행 선택 기능이 이 역할을 한다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "indeterminate 를 <input indeterminate /> 처럼 JSX 로 주면 안 되나요?",
      answer:
        "안 된다. indeterminate 는 HTML 속성이 없고 자바스크립트로만 설정하는 DOM 프로퍼티다. React 는 이 이름을 프로퍼티로 설정해 주지 않고, true 같은 불리언 값은 경고와 함께 버린다. 그래서 ref 로 요소를 잡고 커밋 뒤에 el.indeterminate = true 로 직접 설정한다. 접근성 쪽은 브라우저가 이 프로퍼티를 보고 스크린리더에 'mixed' 로 알려 주므로 aria-checked 를 따로 달 필요가 없다.",
    },
    {
      question: "useEffect 와 useLayoutEffect 중 무엇으로 설정해야 하나요?",
      answer:
        "클릭으로 바뀌는 경우에는 차이가 없다. React 18 부터 클릭 같은 discrete 이벤트로 생긴 업데이트는 칠하기 전에 이펙트까지 동기로 실행한다. 차이는 클릭이 아닌 업데이트에서 생긴다. 서버 응답이나 첫 마운트에서 일부 선택으로 시작하면, useEffect 는 칠한 뒤에 돌 수 있어서 대시 없는 체크박스가 한 프레임 보일 수 있다. useLayoutEffect 는 항상 칠하기 전에 돌아서 이 문제가 없다.",
    },
    {
      question: "선택 상태를 항목 수만큼의 boolean 배열로 두면 안 되나요?",
      answer:
        "index 로 묶이기 때문에 위험하다. 목록이 정렬되거나 필터되거나 항목이 하나 빠지면 index 가 가리키는 항목이 바뀌어서, 다른 항목이 체크된 것처럼 보인다. id 로 선택을 저장하면 목록이 어떻게 바뀌어도 같은 항목을 가리킨다. Set 을 쓰면 있는지 확인도 includes 의 O(n) 대신 O(1) 이다.",
    },
    {
      question: "목록이 페이지로 나뉘어 있으면 '전체 선택'은 무엇을 선택해야 하나요?",
      answer:
        "먼저 기획과 정해야 한다. 보통은 '지금 보이는 페이지 전체'를 선택하고, 그 뒤에 '검색 결과 1,234개 모두 선택' 링크를 따로 보여 준다(Gmail 방식). 모두 선택은 id 를 다 받아 오지 않고 '전체 선택 모드 + 제외한 id 목록'으로 저장한 뒤, 서버에 같은 조건으로 일괄 처리를 요청한다. 페이지를 넘길 때 선택을 유지할지도 정해야 하는데, 유지하려면 선택은 id 기준이어야 한다.",
    },
    {
      question: "개수를 세는 데 checked.length 대신 ITEMS 를 다시 거르는 이유는?",
      answer:
        "선택과 목록이 어긋날 수 있어서다. 다른 사람이 항목을 지우거나 새로 받은 목록에서 어떤 항목이 빠지면, 선택 Set 에는 그 id 가 남는다. checked.length 로 세면 화면에 없는 항목까지 세어 '4개 선택됨'처럼 틀리고, 전체 선택도 절대 체크되지 않을 수 있다. 지금 목록을 기준으로 세면 그런 id 는 자연히 빠진다. 서버로 보낼 때도 같은 기준으로 거른다.",
    },
  ],
};
