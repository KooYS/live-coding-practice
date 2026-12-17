import type { Problem } from "./types";

const quick = `import { useState } from "react";

const ITEMS = Array.from({ length: 23 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; pageSize?: number };

export default function App({ items = ITEMS, pageSize = 5 }: Props) {
  const [page, setPage] = useState(1);
  const total = Math.max(1, Math.ceil(items.length / pageSize));
  // items or pageSize can shrink while on a later page; clamp in render, no effect needed.
  const current = Math.min(page, total);
  const start = (current - 1) * pageSize;
  const visible = items.slice(start, start + pageSize);

  return (
    <div>
      <ul>
        {visible.map((item, i) => (
          // Items may repeat; the position in the whole list is unique and never reorders.
          <li key={start + i}>{item}</li>
        ))}
      </ul>
      <button disabled={current === 1} onClick={() => setPage(current - 1)}>
        이전
      </button>
      <span data-testid="page">
        {current} / {total}
      </span>
      <button disabled={current === total} onClick={() => setPage(current + 1)}>
        다음
      </button>
    </div>
  );
}
`;

const practical = `import { useState } from "react";

const ITEMS = Array.from({ length: 23 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; pageSize?: number };

export default function App({ items = ITEMS, pageSize = 5 }: Props) {
  const [page, setPage] = useState(1);
  // A pageSize of 0, a negative or a fraction would give Infinity or NaN pages.
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const total = Math.max(1, Math.ceil(items.length / size));
  // items or pageSize can shrink while on a later page; clamp in render, no effect needed.
  const current = Math.min(page, total);
  const start = (current - 1) * size;
  const visible = items.slice(start, start + size);
  const isFirst = current === 1;
  const isLast = current === total;

  return (
    <div>
      {items.length === 0 ? (
        <p>항목이 없습니다</p>
      ) : (
        <ul>
          {visible.map((item, i) => (
            // Items may repeat; the position in the whole list is unique and never reorders.
            <li key={start + i}>{item}</li>
          ))}
        </ul>
      )}
      {/* nav groups the controls into a landmark screen reader users can jump to. */}
      <nav aria-label="페이지 이동">
        <button type="button" disabled={isFirst} onClick={() => setPage(current - 1)}>
          이전
        </button>
        {/* aria-live reads "2 / 3" after a click, since the button itself does not change. */}
        <span data-testid="page" aria-live="polite">
          {current} / {total}
        </span>
        <button type="button" disabled={isLast} onClick={() => setPage(current + 1)}>
          다음
        </button>
      </nav>
    </div>
  );
}
`;

const scalable = `import { useState } from "react";

const ITEMS = Array.from({ length: 23 }, (_, i) => "항목 " + (i + 1));

type PageToken = number | "gap";

// Pure: which page buttons to show, e.g. 1 … 4 5 6 … 20. Testable without React.
function getPageRange(current: number, total: number, siblings = 1): PageToken[] {
  const from = Math.max(2, current - siblings);
  const to = Math.min(total - 1, current + siblings);
  const range: PageToken[] = [1];
  if (from > 2) range.push("gap");
  for (let p = from; p <= to; p++) range.push(p);
  if (to < total - 1) range.push("gap");
  if (total > 1) range.push(total);
  return range;
}

// Headless: knows only the item count, not the items. With server-side paging the
// same hook takes the total from the API response and start/end become offset/limit.
function usePagination(totalItems: number, pageSize: number) {
  const [page, setPage] = useState(1);
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * size;
  const goTo = (target: number) => setPage(Math.min(Math.max(1, target), totalPages));
  return {
    page: current,
    totalPages,
    start,
    end: Math.min(start + size, totalItems),
    hasPrev: current > 1,
    hasNext: current < totalPages,
    goTo,
    prev: () => goTo(current - 1),
    next: () => goTo(current + 1),
  };
}

type Props = { items?: string[]; pageSize?: number };

export default function App({ items = ITEMS, pageSize = 5 }: Props) {
  const { page, totalPages, start, end, hasPrev, hasNext, goTo, prev, next } = usePagination(items.length, pageSize);
  const visible = items.slice(start, end);

  return (
    <div>
      <ul>
        {visible.map((item, i) => (
          <li key={start + i}>{item}</li>
        ))}
      </ul>
      <nav aria-label="페이지 이동">
        <button type="button" disabled={!hasPrev} onClick={prev}>
          이전
        </button>
        {getPageRange(page, totalPages).map((token, i) =>
          token === "gap" ? (
            <span key={"gap-" + i} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              type="button"
              key={token}
              aria-label={token + "페이지"}
              // aria-current tells assistive tech which page is shown, without disabling the button.
              aria-current={token === page ? "page" : undefined}
              onClick={() => goTo(token)}
            >
              {token}
            </button>
          )
        )}
        <button type="button" disabled={!hasNext} onClick={next}>
          다음
        </button>
        <span data-testid="page" aria-live="polite">
          {page} / {totalPages}
        </span>
      </nav>
    </div>
  );
}
`;

export const pagination: Problem = {
  id: "pagination",
  title: "페이지네이션",
  category: "상태와 리스트",
  minutes: 15,
  summary: "목록을 페이지 단위로 나눠 보여 준다.",
  requirements: [
    "App 은 items(문자열 배열)와 pageSize 를 props 로 받는다. 기본값은 ITEMS 와 5다.",
    "현재 페이지의 항목만 li 로 보여 준다.",
    '"이전"과 "다음" 버튼으로 페이지를 옮긴다.',
    '첫 페이지에서는 "이전"이, 마지막 페이지에서는 "다음"이 비활성화(disabled)된다.',
    'data-testid="page" 요소에 "현재 / 전체" 형식으로 표시한다. 예: "1 / 3"',
  ],
  starter: `const ITEMS = Array.from({ length: 23 }, (_, i) => "항목 " + (i + 1));

type Props = { items?: string[]; pageSize?: number };

export default function App({ items = ITEMS, pageSize = 5 }: Props) {
  return (
    <div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button>이전</button>
      <span data-testid="page">1 / 1</span>
      <button>다음</button>
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const ITEMS = Array.from({ length: 12 }, (_, i) => "항목 " + (i + 1));
const names = () => screen.queryAllByRole("listitem").map((li) => li.textContent);
const page = () => screen.getByTestId("page").textContent;
const prev = () => screen.getByRole("button", { name: "이전" }) as HTMLButtonElement;
const next = () => screen.getByRole("button", { name: "다음" }) as HTMLButtonElement;

test("첫 페이지에는 pageSize 개만 보인다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  expect(names()).toEqual(["항목 1", "항목 2", "항목 3", "항목 4", "항목 5"]);
  expect(page()).toBe("1 / 3");
});

test("첫 페이지에서는 이전 버튼이 비활성화된다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  expect(prev().disabled).toBe(true);
  expect(next().disabled).toBe(false);
});

test("다음 버튼으로 다음 페이지를 본다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  fireEvent.click(next());
  expect(names()).toEqual(["항목 6", "항목 7", "항목 8", "항목 9", "항목 10"]);
  expect(page()).toBe("2 / 3");
  expect(prev().disabled).toBe(false);
});

test("마지막 페이지는 남은 항목만 보이고 다음 버튼이 비활성화된다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  fireEvent.click(next());
  fireEvent.click(next());
  expect(names()).toEqual(["항목 11", "항목 12"]);
  expect(page()).toBe("3 / 3");
  expect(next().disabled).toBe(true);
});

test("이전 버튼으로 돌아간다", () => {
  render(<App items={ITEMS} pageSize={5} />);
  fireEvent.click(next());
  fireEvent.click(prev());
  expect(names()[0]).toBe("항목 1");
  expect(page()).toBe("1 / 3");
});

test("pageSize 가 바뀌면 전체 페이지 수도 바뀐다", () => {
  render(<App items={ITEMS} pageSize={4} />);
  expect(names()).toHaveLength(4);
  expect(page()).toBe("1 / 3");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "15분 안에 요구사항을 통과시켜야 할 때. 면접 첫 답안으로 충분하다.",
      points: [
        "state 는 현재 페이지 번호 하나다. 전체 페이지 수와 보여 줄 항목은 렌더 중에 계산한다.",
        "페이지를 전체 페이지 수로 잘라(clamp) 쓴다. items 가 줄어 지금 페이지가 없어져도 effect 없이 마지막 페이지를 보여 준다.",
        "항목이 0개여도 전체 페이지를 1로 둔다. 그렇지 않으면 '0 / 0' 이 보이고 첫 페이지인데 이전 버튼이 켜진다.",
        "key 는 전체 목록에서의 위치(start + i)다. 같은 글자의 항목이 있어도 겹치지 않고, 목록 순서가 바뀌지 않으니 위치가 안정적이다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 기능을 끝내고 시간이 남았을 때, 또는 '잘못된 값이 들어오면?'과 접근성을 물을 때.",
      points: [
        "pageSize 가 0, 음수, 소수면 1 이상의 정수로 바꾼다. 0 으로 나누면 전체 페이지가 Infinity 가 되어 화면이 깨진다.",
        "빈 목록이면 '항목이 없습니다'를 보여 준다. 빈 ul 과 비활성 버튼만 있으면 고장 난 것처럼 보인다.",
        "버튼을 nav(aria-label)로 묶는다. 스크린리더 사용자가 랜드마크로 바로 이동할 수 있다.",
        "페이지 표시에 aria-live 를 붙인다. 다음을 눌러도 버튼 이름은 그대로라서, 몇 페이지인지 읽어 줄 곳이 따로 필요하다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "페이지 번호 버튼(1 … 4 5 6 … 20)이 필요하거나, 같은 페이지네이션을 서버 페이징 목록에도 써야 할 때.",
      points: [
        "usePagination 훅은 항목이 아니라 항목 수만 받는다. 서버 페이징이면 API 의 total 을 넣고 start, end 를 offset, limit 으로 쓴다.",
        "보여 줄 페이지 번호는 getPageRange 순수 함수가 정한다. 생략(…) 규칙을 React 없이 테스트할 수 있다.",
        "현재 페이지 번호에는 aria-current=\"page\" 를 붙인다. disabled 로 끄면 포커스가 빠져서 지금 위치를 알 수 없다.",
        "지금 과한 이유: 요구사항은 이전·다음 버튼뿐이고 데이터도 메모리에 있어서, 훅과 범위 함수는 15분 안에 읽고 검증할 코드만 늘린다.",
        "+ 로 바뀌는 조건: 페이지가 10개를 넘어 번호로 바로 이동해야 하거나, 두 군데 이상의 목록이 같은 페이지네이션을 써야 할 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "items 가 바뀌어서 지금 페이지가 없어지면 useEffect 로 page 를 고치면 안 되나요?",
      answer:
        "effect 로 고치면 잘못된 페이지(빈 목록)로 한 번 그린 뒤 다시 그린다. 화면이 깜빡이고 렌더가 두 번 일어난다. 렌더 중에 Math.min(page, total) 로 자르면 처음부터 맞는 화면이 나온다. 버튼에서는 state 의 page 가 아니라 자른 current 를 기준으로 움직여야 '다음'을 눌렀는데 그대로인 문제가 없다.",
    },
    {
      question: "검색어가 바뀌면 1페이지로 돌아가게 하려면?",
      answer:
        "가장 간단한 방법은 부모가 <App key={query} items={filtered} /> 처럼 key 를 바꿔서 페이지 state 를 새로 만드는 것이다. 검색어를 바꾸는 이벤트 핸들러에서 setPage(1) 을 같이 부르는 방법도 있다. effect 에서 items 를 지켜보다 setPage(1) 을 하는 것은 한 번 틀린 화면을 그린 뒤 고치는 방식이라 피한다.",
    },
    {
      question: "페이지 번호를 URL(?page=2)에 두지 않은 이유는?",
      answer:
        "이 문제는 컴포넌트 하나라 useState 가 가장 짧다. 실제 목록 화면이라면 URL 에 두는 편이 맞다. 새로고침, 뒤로 가기, 링크 공유에서 같은 페이지가 나오기 때문이다. 그때는 page state 를 없애고 URL 검색 파라미터를 읽고 쓰면 되고, clamp 와 계산 로직은 그대로다.",
    },
    {
      question: "왜 무한 스크롤이 아니라 페이지네이션인가요?",
      answer:
        "페이지네이션은 위치를 기억하고 공유하기 쉽고, 특정 항목으로 돌아오기 쉽고, footer 에 닿을 수 있다. 검색 결과나 관리 화면처럼 '몇 번째쯤'이 중요한 곳에 맞다. 무한 스크롤은 피드처럼 훑어보는 화면에 맞지만 DOM 이 계속 늘어서 가상화가 필요해지고, 키보드·스크린리더 사용자가 끝을 알기 어렵다.",
    },
    {
      question: "목록이 10만 개고 서버에서 받아 와야 한다면 무엇이 달라지나요?",
      answer:
        "클라이언트에서 slice 하지 않고 page 와 pageSize 로 서버에 요청한다. 응답에 total 이 있으면 지금 구조 그대로 전체 페이지를 계산한다. 페이지를 빠르게 넘기면 늦게 온 이전 요청이 화면을 덮을 수 있으니 AbortController 나 요청 키 비교로 막고, 이전 페이지 데이터를 유지한 채 로딩을 표시한다. 데이터가 계속 추가되는 목록이면 offset 대신 cursor 기반으로 바꿔야 중복·누락이 없다.",
    },
  ],
};
