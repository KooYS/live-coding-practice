import type { Problem } from "../types";

export const jsLruCache: Problem = {
  id: "js-lru-cache",
  title: "LRU 캐시",
  category: "JavaScript 구현",
  minutes: 20,
  summary: "용량이 차면 가장 오래 쓰지 않은 항목부터 버리는 LRU 캐시 클래스를 만든다.",
  requirements: [
    "LRUCache 클래스를 export 한다. new LRUCache(capacity) 로 만든다.",
    "get(key) 는 값을 돌려주고, 없으면 -1 을 돌려준다. get 한 항목은 가장 최근에 쓴 항목이 된다.",
    "put(key, value) 는 값을 넣는다. 이미 있는 key 면 값을 바꾸고 가장 최근에 쓴 항목이 된다.",
    "넣은 뒤 개수가 capacity 를 넘으면 가장 오래 쓰지 않은 항목을 지운다.",
    "size 속성은 현재 개수다.",
    "get 과 put 은 O(1) 이 되도록 한다. (힌트: Map 은 넣은 순서를 기억한다)",
  ],
  reference: { label: "LeetCode 146. LRU Cache", url: "https://leetcode.com/problems/lru-cache/" },
  starter: `export class LRUCache<V = any> {
  constructor(private capacity: number) {}

  get size() {
    return 0;
  }

  get(key: string | number): V | -1 {
    return -1;
  }

  put(key: string | number, value: V) {}
}

const cache = new LRUCache<string>(2);
cache.put("a", "사과");

export default function App() {
  return <p>{String(cache.get("a"))}</p>;
}
`,
  tests: `import { test, expect } from "./lcp";
import { LRUCache } from "./App";

test("넣은 값을 꺼낸다", () => {
  const cache = new LRUCache(2);
  cache.put("a", 1);
  cache.put("b", 2);
  expect(cache.get("a")).toBe(1);
  expect(cache.get("b")).toBe(2);
  expect(cache.size).toBe(2);
});

test("없는 key 는 -1 이다", () => {
  const cache = new LRUCache(2);
  expect(cache.get("x")).toBe(-1);
});

test("용량을 넘으면 가장 오래 쓰지 않은 항목을 지운다", () => {
  const cache = new LRUCache(2);
  cache.put("a", 1);
  cache.put("b", 2);
  cache.put("c", 3);
  expect(cache.get("a")).toBe(-1);
  expect(cache.get("b")).toBe(2);
  expect(cache.get("c")).toBe(3);
  expect(cache.size).toBe(2);
});

test("get 한 항목은 최근 항목이 되어 살아남는다", () => {
  const cache = new LRUCache(2);
  cache.put("a", 1);
  cache.put("b", 2);
  cache.get("a");
  cache.put("c", 3);
  expect(cache.get("a")).toBe(1);
  expect(cache.get("b")).toBe(-1);
});

test("이미 있는 key 를 put 하면 값을 바꾸고 최근 항목이 된다", () => {
  const cache = new LRUCache(2);
  cache.put("a", 1);
  cache.put("b", 2);
  cache.put("a", 10);
  expect(cache.size).toBe(2);
  cache.put("c", 3);
  expect(cache.get("a")).toBe(10);
  expect(cache.get("b")).toBe(-1);
});

test("LeetCode 예시", () => {
  const cache = new LRUCache(2);
  cache.put(1, 1);
  cache.put(2, 2);
  expect(cache.get(1)).toBe(1);
  cache.put(3, 3);
  expect(cache.get(2)).toBe(-1);
  cache.put(4, 4);
  expect(cache.get(1)).toBe(-1);
  expect(cache.get(3)).toBe(3);
  expect(cache.get(4)).toBe(4);
});

test("값이 0 이나 null 이어도 그대로 돌려준다", () => {
  const cache = new LRUCache(2);
  cache.put("zero", 0);
  cache.put("nil", null);
  expect(cache.get("zero")).toBe(0);
  expect(cache.get("nil")).toBeNull();
});
`,
  solution: `export class LRUCache<V = any> {
  // A Map iterates in insertion order, so its first key is the least recently used.
  private map = new Map<string | number, V>();

  constructor(private capacity: number) {}

  get size() {
    return this.map.size;
  }

  get(key: string | number): V | -1 {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key) as V;
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  put(key: string | number, value: V) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      this.map.delete(this.map.keys().next().value as string | number);
    }
  }
}

const cache = new LRUCache<string>(2);
cache.put("a", "사과");

export default function App() {
  return <p>{String(cache.get("a"))}</p>;
}
`,
};
