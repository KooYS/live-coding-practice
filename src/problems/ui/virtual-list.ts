import type { Problem } from "../types";

const quick = `import { useState } from "react";

const ITEMS = Array.from({ length: 10000 }, (_, i) => "항목 " + (i + 1));
// Extra rows above and below, so a fast scroll does not show blank space before React catches up.
const BUFFER = 3;

type Props = { items?: string[]; rowHeight?: number; height?: number };

export default function App({ items = ITEMS, rowHeight = 30, height = 300 }: Props) {
  const [scrollTop, setScrollTop] = useState(0);

  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - BUFFER);
  const last = Math.min(items.length, Math.ceil((scrollTop + height) / rowHeight) + BUFFER);

  return (
    <div
      data-testid="viewport"
      style={{ height, overflowY: "auto" }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      {/* Full height keeps the scrollbar honest even though only a few rows exist. */}
      <ul
        style={{
          position: "relative",
          height: items.length * rowHeight,
          margin: 0,
          padding: 0,
          listStyle: "none",
        }}
      >
        {items.slice(first, last).map((item, i) => (
          <li
            // The row's index in the whole list: stays the same while it is in view.
            key={first + i}
            style={{
              position: "absolute",
              top: (first + i) * rowHeight,
              left: 0,
              right: 0,
              height: rowHeight,
            }}
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
`;

const practical = `import { memo, useState } from "react";

const ITEMS = Array.from({ length: 10000 }, (_, i) => "항목 " + (i + 1));
const OVERSCAN = 3;

type RowProps = { item: string; index: number; rowHeight: number; total: number };

// Rows still in range get the same props after a shift, so memo skips them.
const Row = memo(function Row({ item, index, rowHeight, total }: RowProps) {
  return (
    <li
      // Only a slice of the list exists; tell screen readers where this row really is.
      aria-setsize={total}
      aria-posinset={index + 1}
      style={{ position: "absolute", top: index * rowHeight, left: 0, right: 0, height: rowHeight }}
    >
      {item}
    </li>
  );
});

type Props = { items?: string[]; rowHeight?: number; height?: number };

export default function App({ items = ITEMS, rowHeight = 30, height = 300 }: Props) {
  // The first visible row, not scrollTop: most scroll events stay inside the same row,
  // and setting the same number again does not re-render.
  const [start, setStart] = useState(0);

  const visibleCount = Math.ceil(height / rowHeight) + 1;
  const first = Math.max(0, start - OVERSCAN);
  const last = Math.min(items.length, start + visibleCount + OVERSCAN);

  return (
    <div
      data-testid="viewport"
      style={{ height, overflowY: "auto" }}
      onScroll={(event) => setStart(Math.floor(event.currentTarget.scrollTop / rowHeight))}
    >
      <ul
        style={{ position: "relative", height: items.length * rowHeight, margin: 0, padding: 0, listStyle: "none" }}
      >
        {items.slice(first, last).map((item, i) => (
          <Row key={first + i} item={item} index={first + i} rowHeight={rowHeight} total={items.length} />
        ))}
      </ul>
    </div>
  );
}
`;

const scalable = `import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";

const ITEMS = Array.from({ length: 10000 }, (_, i) => "항목 " + (i + 1));

type VirtualListProps<T> = {
  items: T[];
  height: number;
  /** Known height per row. Rows may differ, e.g. headers and messages. */
  getItemHeight: (index: number) => number;
  getKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => ReactNode;
  overscan?: number;
};

// offsets[i] is the top of row i; offsets[count] is the total height.
function buildOffsets(count: number, getItemHeight: (index: number) => number) {
  const offsets = new Array<number>(count + 1);
  offsets[0] = 0;
  for (let i = 0; i < count; i++) offsets[i + 1] = offsets[i] + getItemHeight(i);
  return offsets;
}

// The row that contains y: binary search, O(log n) per scroll instead of walking every row.
function rowAt(offsets: number[], y: number) {
  let low = 0;
  let high = offsets.length - 2;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (offsets[mid] <= y) low = mid;
    else high = mid - 1;
  }
  return low;
}

function VirtualList<T>({ items, height, getItemHeight, getKey, renderItem, overscan = 3 }: VirtualListProps<T>) {
  const offsets = useMemo(() => buildOffsets(items.length, getItemHeight), [items.length, getItemHeight]);
  // Only the first visible row is state, so a scroll inside the same row does not re-render.
  const [start, setStart] = useState(0);
  // Bottom of the viewport is at most one row below start + height; recomputed on every render,
  // so a new height or item count applies without waiting for a scroll.
  const end = rowAt(offsets, offsets[Math.min(start + 1, items.length)] + height);

  const first = Math.max(0, start - overscan);
  const last = Math.min(items.length - 1, end + overscan);
  const rows: ReactNode[] = [];
  for (let i = first; i <= last; i++) {
    rows.push(
      <li
        key={getKey(items[i], i)}
        style={{ position: "absolute", top: offsets[i], left: 0, right: 0, height: offsets[i + 1] - offsets[i] }}
      >
        {renderItem(items[i], i)}
      </li>
    );
  }

  return (
    <div
      data-testid="viewport"
      style={{ height, overflowY: "auto" }}
      onScroll={(event) => setStart(rowAt(offsets, event.currentTarget.scrollTop))}
    >
      <ul style={{ position: "relative", height: offsets[items.length], margin: 0, padding: 0, listStyle: "none" }}>
        {rows}
      </ul>
    </div>
  );
}

type Props = { items?: string[]; rowHeight?: number; height?: number };

export default function App({ items = ITEMS, rowHeight = 30, height = 300 }: Props) {
  // Stable, so the offsets are rebuilt only when rowHeight or the item count changes.
  const getItemHeight = useCallback(() => rowHeight, [rowHeight]);

  return (
    <VirtualList
      items={items}
      height={height}
      getItemHeight={getItemHeight}
      // Strings in this list are unique; real data would use an id.
      getKey={(item) => item}
      renderItem={(item) => item}
    />
  );
}
`;

export const virtualList: Problem = {
  id: "virtual-list",
  title: "가상 리스트",
  category: "UI 컴포넌트",
  minutes: 25,
  summary: "항목이 아주 많아도 화면에 보이는 행만 그리는 목록을 만든다.",
  requirements: [
    "App 은 items(문자열 배열), rowHeight, height 를 props 로 받는다. 기본값은 ITEMS, 30, 300 이다.",
    'data-testid="viewport" 요소는 높이가 height px 이고 세로로 스크롤된다.',
    "스크롤할 수 있는 전체 높이는 items.length × rowHeight px 이다.",
    "화면에 보이는 행과 위아래 여유분만 li 로 그린다. 한 번에 그리는 li 는 30개를 넘지 않는다.",
    "각 행의 높이는 rowHeight px 이고, 전체 목록에서의 제 위치에 놓인다.",
    "스크롤하면 그 위치의 행이 보인다.",
  ],
  starter: `const ITEMS = Array.from({ length: 10000 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; rowHeight?: number; height?: number };

export default function App({ items = ITEMS, rowHeight = 30, height = 300 }: Props) {
  return (
    <div data-testid="viewport" style={{ height, overflowY: "auto" }}>
      <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {items.map((item) => (
          <li key={item} style={{ height: rowHeight }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const ITEMS = Array.from({ length: 1000 }, (_, i) => "항목 " + (i + 1));
const viewport = () => screen.getByTestId("viewport");
const rowCount = () => screen.getAllByRole("listitem").length;

function scrollTo(top: number) {
  viewport().scrollTop = top;
  fireEvent.scroll(viewport());
}

test("viewport 높이는 height 이고 전체 스크롤 높이는 항목 수 × rowHeight 다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  expect(viewport().clientHeight).toBe(300);
  expect(viewport().scrollHeight).toBe(30000);
});

test("처음에는 앞쪽 행만 그린다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  expect(screen.getByText("항목 1")).toBeTruthy();
  expect(screen.getByText("항목 10")).toBeTruthy();
  expect(rowCount() <= 30).toBe(true);
  expect(screen.queryByText("항목 500")).toBeNull();
});

test("스크롤하면 그 위치의 행을 그린다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  scrollTo(15000);
  expect(screen.getByText("항목 501")).toBeTruthy();
  expect(screen.getByText("항목 510")).toBeTruthy();
  expect(screen.queryByText("항목 1")).toBeNull();
  expect(rowCount() <= 30).toBe(true);
});

test("행은 전체 목록에서의 제 위치에 놓인다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  scrollTo(15000);
  const row = screen.getByText("항목 501").closest("li")!;
  const offset = row.getBoundingClientRect().top - viewport().getBoundingClientRect().top;
  expect(Math.round(offset)).toBe(0);
  expect(row.offsetHeight).toBe(30);
});

test("맨 끝까지 스크롤하면 마지막 행이 보인다", () => {
  render(<App items={ITEMS} rowHeight={30} height={300} />);
  scrollTo(30000 - 300);
  expect(screen.getByText("항목 1000")).toBeTruthy();
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 고정 높이 가상 리스트를 통과시켜야 할 때. 계산식 두 줄을 설명할 수 있으면 충분하다.",
      points: [
        "ul 에 전체 높이(항목 수 × 행 높이)를 주고 보이는 행만 absolute 로 제 위치(index × 행 높이)에 놓는다. 스크롤바는 1만 개짜리처럼 동작하고 DOM 에는 20개 안팎만 있다.",
        "first = floor(scrollTop / 행 높이), last = ceil((scrollTop + 높이) / 행 높이) 로 보이는 범위를 구하고 위아래로 BUFFER 만큼 더 그린다. 빠르게 스크롤할 때 빈칸이 덜 보인다.",
        "key 는 전체 목록에서의 index 다. 화면에 남아 있는 행은 스크롤해도 같은 key 라 다시 만들어지지 않는다.",
        "범위는 렌더 중에 계산하고 state 는 scrollTop 하나다.",
        "알고 있는 한계: 스크롤 이벤트마다 렌더한다. 물어보면 '보이는 첫 행 번호를 state 로 두면 같은 행 안의 스크롤은 렌더를 건너뛴다'고 답한다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "실제로 긴 목록(로그, 거래 내역)을 보여 줄 때, 또는 '스크롤할 때 몇 번 렌더되나요?'를 물을 때.",
      points: [
        "scrollTop 대신 보이는 첫 행 번호(start)를 state 로 둔다. 행 높이 30px 안에서 움직이는 스크롤 이벤트는 같은 숫자를 set 하므로 React 가 렌더를 건너뛰고, 행 경계를 넘을 때만 다시 그린다.",
        "행을 memo 컴포넌트로 뺀다. 범위가 한 칸 밀려도 계속 보이는 행은 props 가 같아서 다시 렌더되지 않고, 새로 들어온 행만 그린다.",
        "li 에 aria-setsize 와 aria-posinset 을 준다. DOM 에는 일부만 있어도 스크린리더가 '1000개 중 501번째'로 읽는다.",
        "키보드 스크롤은 브라우저에 맡긴다. Chrome 130 이상과 Firefox 는 스크롤 영역에 Tab 으로 포커스가 가지만 Safari 는 아니다. Safari 지원이 필요하면 tabIndex 0 에 role=\"region\" 과 aria-label 을 붙이고, jsx-a11y 의 no-noninteractive-tabindex 는 이유를 적고 예외로 둔다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "행 높이가 제각각(날짜 구분선, 길이가 다른 메시지)이거나 같은 가상 리스트를 여러 데이터에 써야 할 때.",
      points: [
        "VirtualList<T> 를 제네릭으로 만들고 getKey, renderItem 을 받는다. 문자열이든 메시지 객체든 같은 컴포넌트를 쓴다.",
        "행마다 높이가 달라도 되도록 누적 높이 배열(offsets)을 한 번 만들고, 스크롤 위치의 행은 이진 탐색으로 찾는다. 1만 행에서도 스크롤 한 번에 비교 14번 정도다.",
        "state 는 첫 행 번호 하나이고, 끝 행은 렌더 중에 계산한다. 높이 props 나 항목 수가 바뀌면 스크롤을 기다리지 않고 바로 반영된다.",
        "지금 과한 이유: 이 문제는 모든 행 높이가 같아서 나눗셈 한 번이면 되는 걸 배열과 이진 탐색으로 푼다.",
        "+ 로 바뀌는 조건: 행 높이가 다를 때. 높이를 미리 모르고 그려 봐야 알면(측정, ResizeObserver, 스크롤 위치 보정) 직접 짜지 말고 TanStack Virtual 의 measureElement 나 react-window 를 쓴다.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "가상화하면 무엇을 잃나요?",
      answer:
        "화면 밖 행이 DOM 에 없어서 브라우저의 페이지 내 찾기(Ctrl+F)가 그 행을 못 찾고, 스크린리더도 목록 전체를 훑을 수 없다. 높이가 다른 행은 미리 알아야 하고, 스크롤 중 행을 그리는 비용이 생긴다. 그래서 수백 개 수준이면 가상화 대신 CSS content-visibility: auto 로 화면 밖 렌더링 비용만 줄이는 쪽을 먼저 본다. DOM 은 남아 있어서 찾기와 접근성이 유지된다.",
    },
    {
      question: "행 위치를 absolute top 으로 주는 것과 위아래 빈 div(spacer)로 미는 방법은 무엇이 다른가요?",
      answer:
        "spacer 방식은 위에 first × 행 높이, 아래에 나머지 높이만큼 빈 요소를 두고 행은 일반 흐름으로 쌓는다. 행이 일반 흐름이라 높이를 몰라도 자연스럽게 쌓이는 장점이 있다. absolute 방식은 행마다 위치가 독립적이라 한 행의 높이 변화가 다른 행을 밀지 않고, 범위가 바뀔 때 레이아웃 계산이 단순하다. transform: translateY 로 옮기면 top 보다 레이아웃을 덜 건드린다.",
    },
    {
      question: "key 를 index 로 쓰면 안 된다고 하지 않았나요?",
      answer:
        "여기서 쓰는 index 는 slice 안의 순번이 아니라 전체 목록에서의 위치다. 목록이 고정이면 같은 위치는 같은 항목이라 key 가 안정적이다. slice 안의 순번 i 를 그대로 key 로 쓰면 스크롤할 때마다 모든 행의 key 가 바뀌어 전부 다시 만들어진다. 항목이 중간에 추가, 삭제되는 목록이라면 위치도 항목을 가리키지 않으므로 id 를 key 로 쓴다.",
    },
    {
      question: "스크롤 이벤트를 requestAnimationFrame 이나 throttle 로 줄여야 하지 않나요?",
      answer:
        "scroll 이벤트는 이미 대부분의 브라우저에서 프레임에 한 번 정도로 묶여 온다. throttle 을 걸면 범위 갱신이 늦어져 빠르게 스크롤할 때 빈칸이 보인다. 그래서 이벤트 수를 줄이기보다, 실무 품질 답안처럼 '행이 바뀔 때만 렌더'로 렌더 수를 줄이는 게 낫다. 렌더 자체가 무거우면 overscan 을 늘려 빈칸을 가린다.",
    },
    {
      question: "특정 항목(예: 500번)으로 바로 스크롤하려면?",
      answer:
        "그 행의 위치를 계산해 viewport 의 scrollTop 에 넣는다. 고정 높이면 index × 행 높이, 높이가 다르면 offsets[index] 다. scroll 이벤트가 나면서 범위가 따라 바뀐다. 가운데에 오게 하려면 (viewport 높이 - 행 높이) / 2 를 빼고, 부드럽게 가려면 scrollTo({ top, behavior: 'smooth' }) 를 쓴다. 그 행은 아직 DOM 에 없어서 scrollIntoView 는 쓸 수 없다.",
    },
  ],
};
