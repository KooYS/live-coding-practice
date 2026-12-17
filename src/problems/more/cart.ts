import type { Problem } from "../types";

const quick = `import { createContext, useContext, useReducer } from "react";
import type { Dispatch, ReactNode } from "react";

const PRODUCTS = [
  { id: 1, name: "사과", price: 1000 },
  { id: 2, name: "바나나", price: 1500 },
  { id: 3, name: "체리", price: 3000 },
];

// productId -> quantity
type CartState = { [productId: number]: number };
type Action = { type: "add"; id: number } | { type: "remove"; id: number };

function reducer(state: CartState, action: Action): CartState {
  const quantity = state[action.id] ?? 0;
  if (action.type === "add") return { ...state, [action.id]: quantity + 1 };
  if (quantity <= 1) {
    const next = { ...state };
    delete next[action.id];
    return next;
  }
  return { ...state, [action.id]: quantity - 1 };
}

const CartContext = createContext<{ state: CartState; dispatch: Dispatch<Action> } | null>(null);

function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {});
  return <CartContext.Provider value={{ state, dispatch }}>{children}</CartContext.Provider>;
}

function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider 안에서만 쓸 수 있다");
  const lines = PRODUCTS.filter((product) => value.state[product.id]).map((product) => ({
    ...product,
    quantity: value.state[product.id],
  }));
  return { lines, dispatch: value.dispatch };
}

function Header() {
  const { lines } = useCart();
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  return <p data-testid="cart-count">장바구니 {count}개</p>;
}

function ProductList() {
  const { dispatch } = useCart();
  return (
    <ul>
      {PRODUCTS.map((product) => (
        <li key={product.id}>
          {product.name} {product.price}원{" "}
          <button aria-label={product.name + " 담기"} onClick={() => dispatch({ type: "add", id: product.id })}>
            담기
          </button>
        </li>
      ))}
    </ul>
  );
}

function Cart() {
  const { lines, dispatch } = useCart();
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return (
    <div>
      <ul data-testid="cart">
        {lines.map((line) => (
          <li key={line.id}>
            {line.name} x {line.quantity}{" "}
            <button aria-label={line.name + " 빼기"} onClick={() => dispatch({ type: "remove", id: line.id })}>
              빼기
            </button>
          </li>
        ))}
      </ul>
      <p data-testid="total">합계 {total.toLocaleString("ko-KR")}원</p>
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Header />
      <ProductList />
      <Cart />
    </CartProvider>
  );
}
`;

const practical = `import { createContext, useContext, useReducer } from "react";
import type { Dispatch, ReactNode } from "react";

type Product = { id: number; name: string; price: number };

const PRODUCTS: Product[] = [
  { id: 1, name: "사과", price: 1000 },
  { id: 2, name: "바나나", price: 1500 },
  { id: 3, name: "체리", price: 3000 },
];

// productId -> quantity. Only ids and counts live in state; names and prices stay in PRODUCTS.
type CartState = { [productId: number]: number };
type Action = { type: "add"; id: number } | { type: "remove"; id: number };

function reducer(state: CartState, action: Action): CartState {
  const quantity = state[action.id] ?? 0;
  if (action.type === "add") return { ...state, [action.id]: quantity + 1 };
  // Removing something that is not in the cart returns the same object, so nothing re-renders.
  if (quantity === 0) return state;
  if (quantity === 1) {
    const next = { ...state };
    delete next[action.id];
    return next;
  }
  return { ...state, [action.id]: quantity - 1 };
}

// Two contexts: components that only dispatch (the product list) do not re-render
// when the cart changes, because the dispatch function never changes.
const CartStateContext = createContext<CartState | null>(null);
const CartDispatchContext = createContext<Dispatch<Action> | null>(null);

function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {});
  return (
    <CartDispatchContext.Provider value={dispatch}>
      <CartStateContext.Provider value={state}>{children}</CartStateContext.Provider>
    </CartDispatchContext.Provider>
  );
}

function useCartDispatch() {
  const dispatch = useContext(CartDispatchContext);
  if (!dispatch) throw new Error("CartProvider 안에서만 쓸 수 있다");
  return dispatch;
}

// Count and total are derived here once, so Header and Cart cannot disagree.
function useCart() {
  const state = useContext(CartStateContext);
  if (!state) throw new Error("CartProvider 안에서만 쓸 수 있다");
  const lines = PRODUCTS.filter((product) => state[product.id]).map((product) => ({
    ...product,
    quantity: state[product.id],
  }));
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return { lines, count, total };
}

const formatWon = (amount: number) => amount.toLocaleString("ko-KR") + "원";

function Header() {
  const { count } = useCart();
  // aria-live: screen readers hear the new count after pressing a 담기 button elsewhere.
  return (
    <p data-testid="cart-count" aria-live="polite">
      장바구니 {count}개
    </p>
  );
}

function ProductList() {
  const dispatch = useCartDispatch();
  return (
    <ul>
      {PRODUCTS.map((product) => (
        <li key={product.id}>
          {product.name} {formatWon(product.price)}{" "}
          <button type="button" aria-label={product.name + " 담기"} onClick={() => dispatch({ type: "add", id: product.id })}>
            담기
          </button>
        </li>
      ))}
    </ul>
  );
}

function Cart() {
  const { lines, total } = useCart();
  const dispatch = useCartDispatch();
  return (
    <section aria-label="장바구니">
      {/* The list stays in the DOM even when empty so its position does not jump. */}
      <ul data-testid="cart">
        {lines.map((line) => (
          <li key={line.id}>
            {line.name} x {line.quantity}{" "}
            <button type="button" aria-label={line.name + " 빼기"} onClick={() => dispatch({ type: "remove", id: line.id })}>
              빼기
            </button>
          </li>
        ))}
      </ul>
      {lines.length === 0 && <p>장바구니가 비어 있습니다</p>}
      <p data-testid="total">합계 {formatWon(total)}</p>
    </section>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Header />
      <ProductList />
      <Cart />
    </CartProvider>
  );
}
`;

const scalable = `import { createContext, useContext, useMemo, useReducer } from "react";
import type { ReactNode } from "react";

type Product = { id: number; name: string; price: number };

const PRODUCTS: Product[] = [
  { id: 1, name: "사과", price: 1000 },
  { id: 2, name: "바나나", price: 1500 },
  { id: 3, name: "체리", price: 3000 },
];

// A line keeps a copy of the name and price at the time it was added. The cart no longer
// needs the full catalog, so products can come from a paginated API or several pages.
type CartLine = Product & { quantity: number };
type CartState = { lines: CartLine[] };
type Action =
  | { type: "add"; product: Product }
  | { type: "decrement"; id: number }
  | { type: "setQuantity"; id: number; quantity: number }
  | { type: "clear" };

const MAX_QUANTITY = 99;

function setQuantity(state: CartState, id: number, quantity: number): CartState {
  const clamped = Math.min(Math.max(0, Math.floor(quantity)), MAX_QUANTITY);
  if (clamped === 0) return { lines: state.lines.filter((line) => line.id !== id) };
  return { lines: state.lines.map((line) => (line.id === id ? { ...line, quantity: clamped } : line)) };
}

// Pure and framework-free: every rule of the cart is here and can be unit tested.
function cartReducer(state: CartState, action: Action): CartState {
  switch (action.type) {
    case "add": {
      const existing = state.lines.find((line) => line.id === action.product.id);
      if (!existing) return { lines: [...state.lines, { ...action.product, quantity: 1 }] };
      return setQuantity(state, existing.id, existing.quantity + 1);
    }
    case "decrement": {
      const existing = state.lines.find((line) => line.id === action.id);
      return existing ? setQuantity(state, action.id, existing.quantity - 1) : state;
    }
    case "setQuantity":
      return setQuantity(state, action.id, action.quantity);
    case "clear":
      return { lines: [] };
  }
}

// Selectors live next to the reducer, so a new screen reuses them instead of re-deriving.
const selectCount = (state: CartState) => state.lines.reduce((sum, line) => sum + line.quantity, 0);
const selectTotal = (state: CartState) => state.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

type CartActions = {
  add: (product: Product) => void;
  decrement: (id: number) => void;
  setQuantity: (id: number, quantity: number) => void;
  clear: () => void;
};

const CartStateContext = createContext<CartState | null>(null);
const CartActionsContext = createContext<CartActions | null>(null);

function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { lines: [] });
  // Components call named actions, not dispatch, so the action shape can change in one place.
  const actions = useMemo<CartActions>(
    () => ({
      add: (product) => dispatch({ type: "add", product }),
      decrement: (id) => dispatch({ type: "decrement", id }),
      setQuantity: (id, quantity) => dispatch({ type: "setQuantity", id, quantity }),
      clear: () => dispatch({ type: "clear" }),
    }),
    []
  );
  return (
    <CartActionsContext.Provider value={actions}>
      <CartStateContext.Provider value={state}>{children}</CartStateContext.Provider>
    </CartActionsContext.Provider>
  );
}

function useCartState() {
  const state = useContext(CartStateContext);
  if (!state) throw new Error("CartProvider 안에서만 쓸 수 있다");
  return state;
}

function useCartActions() {
  const actions = useContext(CartActionsContext);
  if (!actions) throw new Error("CartProvider 안에서만 쓸 수 있다");
  return actions;
}

const formatWon = (amount: number) => amount.toLocaleString("ko-KR") + "원";

function Header() {
  const count = selectCount(useCartState());
  return (
    <p data-testid="cart-count" aria-live="polite">
      장바구니 {count}개
    </p>
  );
}

function ProductList({ products }: { products: Product[] }) {
  const { add } = useCartActions();
  return (
    <ul>
      {products.map((product) => (
        <li key={product.id}>
          {product.name} {formatWon(product.price)}{" "}
          <button type="button" aria-label={product.name + " 담기"} onClick={() => add(product)}>
            담기
          </button>
        </li>
      ))}
    </ul>
  );
}

function Cart() {
  const state = useCartState();
  const { decrement, clear } = useCartActions();
  return (
    <section aria-label="장바구니">
      <ul data-testid="cart">
        {state.lines.map((line) => (
          <li key={line.id}>
            {line.name} x {line.quantity}{" "}
            <button type="button" aria-label={line.name + " 빼기"} onClick={() => decrement(line.id)}>
              빼기
            </button>
          </li>
        ))}
      </ul>
      {state.lines.length === 0 ? (
        <p>장바구니가 비어 있습니다</p>
      ) : (
        <button type="button" onClick={clear}>
          비우기
        </button>
      )}
      <p data-testid="total">합계 {formatWon(selectTotal(state))}</p>
    </section>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Header />
      <ProductList products={PRODUCTS} />
      <Cart />
    </CartProvider>
  );
}
`;

export const cart: Problem = {
  id: "cart",
  title: "장바구니 (Context + useReducer)",
  category: "구조",
  minutes: 25,
  summary: "여러 컴포넌트가 함께 쓰는 장바구니 상태를 Context 와 useReducer 로 만든다.",
  requirements: [
    "장바구니 상태는 Context 로 내려 주고, 변경은 useReducer 의 action 으로 한다. props 로 여러 단계를 넘기지 않는다.",
    '상품마다 aria-label 이 "사과 담기" 형식인 버튼이 있다. 누르면 그 상품의 수량이 1 늘어난다.',
    'data-testid="cart-count" 요소에 담긴 수량의 합을 "장바구니 N개" 형식으로 보여 준다.',
    'data-testid="cart" 목록에 담긴 상품을 li 로, "사과 x 2" 형식으로 보여 준다.',
    '담긴 상품마다 aria-label 이 "사과 빼기" 형식인 버튼이 있다. 누르면 수량이 1 줄고, 0 이 되면 목록에서 사라진다.',
    'data-testid="total" 요소에 합계를 "합계 5,000원" 형식으로, 천 단위 쉼표를 넣어 보여 준다.',
  ],
  starter: `const PRODUCTS = [
  { id: 1, name: "사과", price: 1000 },
  { id: 2, name: "바나나", price: 1500 },
  { id: 3, name: "체리", price: 3000 },
];

function Header() {
  return <p data-testid="cart-count">장바구니 0개</p>;
}

function ProductList() {
  return (
    <ul>
      {PRODUCTS.map((product) => (
        <li key={product.id}>
          {product.name} {product.price}원 <button aria-label={product.name + " 담기"}>담기</button>
        </li>
      ))}
    </ul>
  );
}

function Cart() {
  return (
    <div>
      <ul data-testid="cart"></ul>
      <p data-testid="total">합계 0원</p>
    </div>
  );
}

export default function App() {
  return (
    <div>
      <Header />
      <ProductList />
      <Cart />
    </div>
  );
}
`,
  tests: `import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect } from "./lcp";
import App from "./App";

const add = (name: string) => fireEvent.click(screen.getByRole("button", { name: name + " 담기" }));
const remove = (name: string) => fireEvent.click(screen.getByRole("button", { name: name + " 빼기" }));
const count = () => screen.getByTestId("cart-count").textContent;
const total = () => screen.getByTestId("total").textContent;
const lines = () =>
  within(screen.getByTestId("cart"))
    .queryAllByRole("listitem")
    .map((li) => li.textContent || "");

test("처음에는 비어 있다", () => {
  render(<App />);
  expect(count()).toBe("장바구니 0개");
  expect(lines()).toHaveLength(0);
  expect(total()).toBe("합계 0원");
});

test("담으면 수량과 합계가 바뀐다", () => {
  render(<App />);
  add("사과");
  expect(count()).toBe("장바구니 1개");
  expect(lines()).toHaveLength(1);
  expect(lines()[0]).toContain("사과 x 1");
  expect(total()).toBe("합계 1,000원");
});

test("같은 상품을 또 담으면 줄이 늘지 않고 수량이 는다", () => {
  render(<App />);
  add("사과");
  add("사과");
  add("체리");
  expect(count()).toBe("장바구니 3개");
  expect(lines()).toHaveLength(2);
  expect(lines()[0]).toContain("사과 x 2");
  expect(lines()[1]).toContain("체리 x 1");
  expect(total()).toBe("합계 5,000원");
});

test("빼면 수량이 1 준다", () => {
  render(<App />);
  add("바나나");
  add("바나나");
  remove("바나나");
  expect(lines()[0]).toContain("바나나 x 1");
  expect(count()).toBe("장바구니 1개");
  expect(total()).toBe("합계 1,500원");
});

test("수량이 0 이 되면 목록에서 사라진다", () => {
  render(<App />);
  add("사과");
  add("체리");
  remove("사과");
  expect(lines()).toHaveLength(1);
  expect(lines()[0]).toContain("체리 x 1");
  expect(total()).toBe("합계 3,000원");
});
`,
  solution: quick,
  answers: [
    {
      label: "시간 안에",
      when: "25분 안에 Context + useReducer 구조를 보여 주고 요구사항을 모두 통과시켜야 할 때.",
      points: [
        "상태는 '상품 id → 수량' 객체 하나다. 이름과 가격은 PRODUCTS 에 이미 있으니 장바구니에 다시 넣지 않는다.",
        "reducer 는 새 객체를 돌려주는 순수 함수다. 수량이 0 이 되면 키를 지워서 목록에서 사라지게 한다.",
        "useCart 훅이 Context 를 읽고 화면용 목록(lines)으로 바꿔 준다. 컴포넌트는 Context 를 직접 만지지 않는다.",
        "Provider 밖에서 쓰면 에러를 던진다. null 을 조용히 넘기면 '왜 안 담기지?'를 한참 찾게 된다.",
      ],
      code: quick,
    },
    {
      label: "실무 품질",
      when: "기본 기능을 끝내고 시간이 남았을 때, 또는 'Context 쓰면 리렌더가 많지 않나요?'라는 질문이 나올 때.",
      points: [
        "Context 를 상태용과 dispatch 용으로 나눈다. dispatch 는 바뀌지 않으므로 담기 버튼만 있는 상품 목록은 장바구니가 바뀌어도 다시 그려지지 않는다.",
        "개수와 합계를 useCart 한 곳에서 계산한다. Header 와 Cart 가 각자 계산하면 하나만 고쳐서 숫자가 어긋날 수 있다.",
        "담기지 않은 상품을 빼면 같은 state 객체를 그대로 돌려준다. 참조가 같으면 React 가 리렌더를 건너뛴다.",
        "빈 장바구니 안내 문구, 금액 포맷 함수, 개수의 aria-live 를 더한다. 담기 버튼과 개수 표시가 떨어져 있어서 스크린리더 사용자는 변화를 알기 어렵다.",
      ],
      code: practical,
    },
    {
      label: "확장 대비",
      when: "상품이 서버에서 페이지 단위로 오거나, 수량 직접 입력·비우기·최대 수량 같은 규칙이 붙는다는 말이 나올 때.",
      points: [
        "장바구니 줄에 담을 때의 이름과 가격을 복사해 둔다. 전체 상품 목록 없이도 장바구니를 그릴 수 있어서 상품이 API 로 나눠 와도 된다.",
        "수량 변경은 setQuantity 하나로 모으고 0~99 로 자른다. 담기, 빼기, 직접 입력이 모두 같은 규칙을 탄다.",
        "컴포넌트는 dispatch 대신 add, decrement 같은 이름 있는 함수를 받는다. action 모양이 바뀌어도 Provider 한 곳만 고친다.",
        "지금 과한 이유: 상품 세 개가 코드에 박혀 있고 동작이 담기·빼기뿐이라, 줄 복사와 액션 객체는 읽을 거리만 늘린다.",
        "+ 로 바뀌는 조건: 상품을 서버에서 받아 오거나, 담은 뒤 가격이 바뀌어도 담을 때 가격을 보여 줘야 하거나, 장바구니 동작이 네 개를 넘을 때.",
      ],
      code: scalable,
    },
  ],
  followUps: [
    {
      question: "Context 만으로도 되는데 왜 useReducer 를 같이 쓰나요?",
      answer:
        "Context 는 값을 내려 주는 통로일 뿐이고, 상태를 어떻게 바꿀지는 정하지 않는다. useState 의 setter 를 내려 주면 각 컴포넌트가 '수량 + 1, 0 이면 삭제' 같은 규칙을 직접 구현하게 되고 규칙이 흩어진다. reducer 에 규칙을 모으면 컴포넌트는 '담았다'는 사실만 알리고, 규칙은 렌더 없이 함수 하나로 테스트할 수 있다.",
    },
    {
      question: "Context 값이 바뀌면 무엇이 다시 렌더되나요? 문제가 되면 어떻게 하나요?",
      answer:
        "그 Context 를 읽는 모든 컴포넌트가 다시 렌더된다. 상태와 dispatch 를 한 객체로 내려 주면 dispatch 만 쓰는 상품 목록도 같이 렌더된다. 첫 단계는 상태 Context 와 dispatch Context 를 나누는 것이다. 그래도 상품 수백 개가 각자 수량을 보여 줘서 느리다면, Context 에는 바뀌지 않는 store 만 넣고 useSyncExternalStore 로 필요한 조각만 구독한다(Redux, Zustand 가 이 방식이다). Profiler 로 실제로 느린지 먼저 잰다.",
    },
    {
      question: "왜 Redux 나 Zustand 를 쓰지 않았나요?",
      answer:
        "요구사항이 Context + useReducer 이고, 상태가 장바구니 하나에 동작이 두 개라 라이브러리 없이도 충분하다. 외부 라이브러리는 구독 단위 리렌더, devtools, 미들웨어(로깅, 저장)가 필요해질 때 이득이다. 화면 여러 곳이 장바구니의 서로 다른 조각을 자주 읽거나, 상태 종류가 장바구니 외에도 늘어나면 그때 옮긴다. reducer 를 순수 함수로 짜 두었으니 옮기는 비용은 작다.",
    },
    {
      question: "장바구니에 상품 id 와 수량만 둘 때와 가격까지 복사해 둘 때는 무엇이 다른가요?",
      answer:
        "id 만 두면 데이터가 한 곳에만 있어서 가격이 바뀌면 장바구니도 바로 따라간다. 대신 장바구니를 그릴 때 전체 상품 목록이 메모리에 있어야 한다. 가격을 복사해 두면 목록 없이 그릴 수 있고 '담을 때 가격'을 보여 줄 수 있지만, 가격이 바뀌었을 때 맞추는 일이 생긴다. 실제 결제 금액은 어느 쪽이든 서버가 다시 계산해야 한다. 클라이언트 합계는 표시용이다.",
    },
    {
      question: "새로고침해도 장바구니가 남아 있게 하려면?",
      answer:
        "useReducer 의 세 번째 인자(초기화 함수)에서 localStorage 를 읽고, state 가 바뀔 때 effect 에서 저장한다. 렌더 중에 localStorage 에 쓰면 순수성이 깨진다. SSR 에서는 서버에 localStorage 가 없어 첫 렌더가 달라지므로 hydration 이후에 읽어야 한다. 로그인 사용자라면 서버 장바구니가 기준이고, localStorage 는 비로그인 상태의 임시 저장으로만 쓴다.",
    },
  ],
};
