import type { Problem } from "../types";

const basic = `type Key = string | number;

export class LRUCache<V = unknown> {
  // A Map iterates in insertion order, so its first key is the least recently used.
  private map = new Map<Key, V>();

  constructor(private capacity: number) {}

  get size() {
    return this.map.size;
  }

  get(key: Key): V | -1 {
    // has, not a truthy check: 0 and null are valid values.
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key) as V;
    // set on an existing key keeps its old position, so delete first to move it to the end.
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  put(key: Key, value: V) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next();
      if (!oldest.done) this.map.delete(oldest.value);
    }
  }
}

const cache = new LRUCache<string>(2);
cache.put("a", "사과");

export default function App() {
  return <p>{String(cache.get("a"))}</p>;
}
`;

const practical = `type Key = string | number;

export class LRUCache<V = unknown> {
  private map = new Map<Key, V>();

  /** onEvict runs for each entry pushed out, e.g. to URL.revokeObjectURL a cached blob URL. */
  constructor(
    private capacity: number,
    private onEvict?: (key: Key, value: V) => void
  ) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError("capacity must be a positive integer, got " + capacity);
    }
  }

  get size() {
    return this.map.size;
  }

  get(key: Key): V | -1 {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key) as V;
    this.touch(key, value);
    return value;
  }

  /** Reads without counting as a use, e.g. for debugging or a cache inspector. */
  peek(key: Key): V | undefined {
    return this.map.get(key);
  }

  has(key: Key): boolean {
    return this.map.has(key);
  }

  put(key: Key, value: V) {
    this.touch(key, value);
    if (this.map.size > this.capacity) {
      const oldest = this.map.entries().next();
      if (!oldest.done) {
        const [oldKey, oldValue] = oldest.value;
        this.map.delete(oldKey);
        this.onEvict?.(oldKey, oldValue);
      }
    }
  }

  delete(key: Key): boolean {
    return this.map.delete(key);
  }

  clear() {
    this.map.clear();
  }

  // set on an existing key keeps its old position, so delete first to move it to the end.
  private touch(key: Key, value: V) {
    this.map.delete(key);
    this.map.set(key, value);
  }
}

const cache = new LRUCache<string>(2, (key) => console.log("evicted", key));
cache.put("a", "사과");

export default function App() {
  return <p>{String(cache.get("a"))}</p>;
}
`;

const linkedList = `type Key = string | number;

// A circular doubly linked list with one sentinel: root.next is the most recent
// entry, root.prev the least recent. The sentinel removes every null check.
class Link {
  prev: Link = this;
  next: Link = this;
}

class Entry<V> extends Link {
  constructor(
    public key: Key,
    public value: V
  ) {
    super();
  }
}

export class LRUCache<V = unknown> {
  // The Map finds an entry in O(1); the list reorders it in O(1).
  private map = new Map<Key, Entry<V>>();
  private root = new Link();

  constructor(private capacity: number) {}

  get size() {
    return this.map.size;
  }

  get(key: Key): V | -1 {
    const entry = this.map.get(key);
    if (!entry) return -1;
    this.moveToFront(entry);
    return entry.value;
  }

  put(key: Key, value: V) {
    const found = this.map.get(key);
    if (found) {
      found.value = value;
      this.moveToFront(found);
      return;
    }
    const entry = new Entry(key, value);
    this.map.set(key, entry);
    this.insertFront(entry);
    if (this.map.size > this.capacity) {
      // Only entries sit between the sentinels, and size > capacity >= 0 means one exists.
      const oldest = this.root.prev as Entry<V>;
      this.unlink(oldest);
      this.map.delete(oldest.key);
    }
  }

  private unlink(link: Link) {
    link.prev.next = link.next;
    link.next.prev = link.prev;
  }

  private insertFront(link: Link) {
    link.prev = this.root;
    link.next = this.root.next;
    this.root.next.prev = link;
    this.root.next = link;
  }

  private moveToFront(link: Link) {
    this.unlink(link);
    this.insertFront(link);
  }
}

const cache = new LRUCache<string>(2);
cache.put("a", "사과");

export default function App() {
  return <p>{String(cache.get("a"))}</p>;
}
`;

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
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "20분 안에 O(1) LRU 를 통과시켜야 할 때. JS 에서는 Map 하나로 끝나는 가장 짧은 답이다.",
      points: [
        "Map 은 넣은 순서대로 순회한다. 쓸 때마다 delete 후 set 해서 맨 뒤로 보내면 맨 앞 key 가 가장 오래 안 쓴 항목이다.",
        "이미 있는 key 에 set 만 하면 값은 바뀌어도 순서는 그대로다. 그래서 get 과 put 모두 delete 를 먼저 한다.",
        "맨 앞 key 는 keys().next() 로 꺼낸다. 순회를 시작만 하고 멈추므로 O(1) 이다.",
        "존재 여부는 has 로 본다. get 결과로 판단하면 값이 undefined 인 항목을 없는 것으로 착각한다.",
        "capacity 검증은 하지 않았다. 면접에서는 '입력 검증은 생성자에서 한다'고 말로 짚는다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "blob URL 이나 큰 응답처럼 쫓겨날 때 정리가 필요한 값을 담을 때, 또는 'peek 이나 delete 는요?'라는 질문이 나올 때.",
      points: [
        "onEvict 콜백으로 쫓겨난 항목을 알린다. blob URL 이면 URL.revokeObjectURL 을 불러 메모리를 돌려준다.",
        "peek 과 has 는 순서를 바꾸지 않는다. 디버깅이나 '있으면 쓰고 없으면 요청' 판단처럼 사용으로 치면 안 되는 읽기에 쓴다.",
        "capacity 가 양의 정수가 아니면 생성자에서 RangeError 를 던진다. 0 이면 넣자마자 지워지는 캐시가 조용히 만들어진다.",
        "delete, clear 를 둬서 로그아웃처럼 캐시를 비워야 할 때 내부 Map 을 건드리지 않게 한다.",
        "없을 때 -1 을 돌려주는 건 LeetCode 규칙이다. 값이 -1 인 항목과 구분되지 않으니 실무라면 undefined 를 돌려준다고 말한다.",
      ],
      code: practical,
    },
    {
      label: "연결 리스트",
      when: "'Map 의 순서에 기대지 말고 직접 구현해 보세요'라는 요구가 나오거나, 삽입 순서를 보장하는 Map 이 없는 언어로 옮길 때.",
      points: [
        "Map 은 key 로 노드를 찾기만 하고, 순서는 이중 연결 리스트가 맡는다. 노드를 떼고 붙이는 건 포인터 몇 개만 바꾸므로 O(1) 이다.",
        "센티넬(root) 하나로 원형 리스트를 만든다. root.next 가 가장 최근, root.prev 가 가장 오래된 항목이라 맨 앞·맨 뒤의 null 검사가 없다.",
        "이미 있는 key 를 put 하면 노드를 새로 만들지 않고 값만 바꾼 뒤 앞으로 옮긴다.",
        "지금 과한 이유: JS 의 Map 은 삽입 순서를 명세로 보장해서, 같은 동작을 세 배 가까운 코드로 다시 쓰는 셈이다.",
        "+ 로 바뀌는 조건: 면접관이 Map 의 순서에 기대지 말라고 하거나, 노드에 만료 시각이나 크기를 붙여 순서와 함께 관리해야 할 때.",
      ],
      code: linkedList,
    },
  ],
  followUps: [
    {
      question: "Map 의 delete 와 set 이 정말 O(1) 인가요?",
      answer:
        "명세는 정확한 복잡도 대신 '평균적으로 원소 수보다 느리게 늘어나는' 접근 시간을 요구하고, V8 같은 주요 엔진은 해시 테이블로 구현해 평균 O(1) 이다. 순회 순서가 삽입 순서라는 건 명세로 보장된다. 그래서 delete 후 set 으로 맨 뒤로 보내는 방식은 표준 동작에 기댄 정상적인 구현이다.",
    },
    {
      question: "WeakMap 으로 LRU 를 만들 수 있나요?",
      answer:
        "없다. WeakMap 은 순회할 수 없고 size 도 없어서 가장 오래된 항목을 찾을 수 없다. key 도 객체만 된다. WeakMap 은 '객체가 사라지면 같이 사라지는 부가 정보'를 붙일 때 쓰고, 개수를 제한하는 캐시는 Map 으로 만든다.",
    },
    {
      question: "React 앱에서는 LRU 캐시를 어디에 쓰나요?",
      answer:
        "썸네일 blob URL, 자주 오가는 상세 페이지 응답, 비싼 계산 결과(예: 마크다운 렌더 결과)를 개수 제한을 두고 모듈 수준에 담을 때 쓴다. 컴포넌트 밖에 있어서 언마운트 뒤에도 남는다. 서버 데이터라면 TanStack Query 의 gcTime 처럼 시간 기반 정리가 더 흔하고, 개수로 묶어야 할 때 LRU 를 쓴다.",
    },
    {
      question: "용량을 항목 수가 아니라 바이트로 제한하려면?",
      answer:
        "항목마다 크기를 함께 저장하고 총합을 들고 있다가, put 뒤 총합이 한도를 넘는 동안 맨 앞 항목을 계속 지운다. 한 번에 여러 개가 빠질 수 있어서 if 가 while 로 바뀐다. npm 의 lru-cache 패키지가 maxSize 와 sizeCalculation 옵션으로 이 방식을 제공한다.",
    },
    {
      question: "여러 요청이 동시에 이 캐시를 쓰면 문제가 없나요?",
      answer:
        "JS 는 한 스레드에서 실행되고 get, put 은 중간에 await 가 없는 동기 코드라 실행 도중 다른 코드가 끼어들지 않는다. 문제는 '없으면 요청해서 넣기'처럼 사이에 await 가 있는 흐름이다. 같은 key 를 두 곳에서 동시에 요청하면 두 번 나가므로, 값 대신 진행 중인 Promise 를 캐시에 넣어 요청을 합친다.",
    },
  ],
};
