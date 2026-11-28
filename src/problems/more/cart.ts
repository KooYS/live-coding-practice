import type { Problem } from "../types";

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
  solution: `import { createContext, useContext, useReducer } from "react";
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
`,
};
