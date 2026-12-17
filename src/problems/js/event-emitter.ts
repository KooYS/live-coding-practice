import type { Problem } from "../types";

const basic = `type Listener = (...args: unknown[]) => void;
type Entry = { listener: Listener; once: boolean };

export class EventEmitter {
  private events = new Map<string, Entry[]>();

  on(name: string, listener: Listener) {
    this.add(name, listener, false);
  }

  off(name: string, listener: Listener) {
    const entries = this.events.get(name);
    if (!entries) return;
    // once keeps the original function in the entry, so off works for it too.
    const index = entries.findIndex((entry) => entry.listener === listener);
    if (index !== -1) entries.splice(index, 1);
  }

  once(name: string, listener: Listener) {
    this.add(name, listener, true);
  }

  emit(name: string, ...args: unknown[]): boolean {
    const entries = this.events.get(name);
    if (!entries || entries.length === 0) return false;
    // Copy so that listeners removed during this emit do not shift the loop.
    for (const entry of [...entries]) {
      // Removed before it runs, so an emit from inside the listener cannot run it again.
      if (entry.once) this.off(name, entry.listener);
      entry.listener(...args);
    }
    return true;
  }

  private add(name: string, listener: Listener, once: boolean) {
    const entries = this.events.get(name) ?? [];
    entries.push({ listener, once });
    this.events.set(name, entries);
  }
}

const bus = new EventEmitter();
bus.on("hello", (who) => console.log("hello", who));

export default function App() {
  return <button onClick={() => bus.emit("hello", "world")}>emit</button>;
}
`;

const practical = `// Event name -> argument tuple, e.g. { save: [id: number]; close: [] }.
type EventMap = Record<string, unknown[]>;
type Listener = (...args: unknown[]) => void;
type Entry = { listener: Listener; once: boolean };

export class EventEmitter<Events extends EventMap = EventMap> {
  private events = new Map<keyof Events, Entry[]>();

  /** Returns a function that removes this listener, handy as a useEffect cleanup. */
  on<K extends keyof Events>(name: K, listener: (...args: Events[K]) => void): () => void {
    return this.add(name, listener, false);
  }

  once<K extends keyof Events>(name: K, listener: (...args: Events[K]) => void): () => void {
    return this.add(name, listener, true);
  }

  off<K extends keyof Events>(name: K, listener: (...args: Events[K]) => void) {
    const entries = this.events.get(name);
    const entry = entries?.find((item) => item.listener === listener);
    if (entry) this.remove(name, entry);
  }

  emit<K extends keyof Events>(name: K, ...args: Events[K]): boolean {
    const entries = this.events.get(name);
    if (!entries) return false;
    const errors: unknown[] = [];
    for (const entry of [...entries]) {
      // Removed by entry, not by function: if the same function was also added
      // with on, off(listener) would remove that one instead.
      if (entry.once) this.remove(name, entry);
      // One failing listener must not stop the ones after it.
      try {
        entry.listener(...args);
      } catch (error) {
        errors.push(error);
      }
    }
    // Still reported to the caller, after every listener had its turn.
    if (errors.length === 1) throw errors[0];
    if (errors.length > 1) throw new AggregateError(errors, "listeners of " + String(name) + " failed");
    return true;
  }

  private add<K extends keyof Events>(name: K, listener: (...args: Events[K]) => void, once: boolean) {
    // Stored loosely typed; on and emit check the arguments per event name.
    const entry: Entry = { listener: listener as Listener, once };
    const entries = this.events.get(name) ?? [];
    entries.push(entry);
    this.events.set(name, entries);
    return () => this.remove(name, entry);
  }

  private remove(name: keyof Events, entry: Entry) {
    const entries = this.events.get(name);
    if (!entries) return;
    const index = entries.indexOf(entry);
    if (index !== -1) entries.splice(index, 1);
    // Drop empty lists so names that are no longer used do not pile up.
    if (entries.length === 0) this.events.delete(name);
  }
}

const bus = new EventEmitter<{ hello: [who: string] }>();
bus.on("hello", (who) => console.log("hello", who));

export default function App() {
  return <button onClick={() => bus.emit("hello", "world")}>emit</button>;
}
`;

export const jsEventEmitter: Problem = {
  id: "js-event-emitter",
  title: "EventEmitter",
  category: "JavaScript 구현",
  minutes: 20,
  summary: "on, off, once, emit 을 가진 이벤트 에미터 클래스를 만든다.",
  requirements: [
    "EventEmitter 클래스를 export 한다.",
    "on(name, listener) 로 등록한 리스너는 emit(name, ...args) 때 등록한 순서대로 args 를 받아 실행된다.",
    "off(name, listener) 는 그 리스너만 지운다. 같은 이벤트의 다른 리스너는 남는다.",
    "once(name, listener) 로 등록한 리스너는 한 번만 실행된다. 실행 전에 off(name, listener) 로 지울 수도 있다.",
    "emit 은 리스너가 하나라도 있었으면 true, 없었으면 false 를 돌려준다.",
    "emit 도중 리스너가 지워져도 이번 emit 의 다른 리스너는 빠짐없이 실행된다.",
  ],
  reference: { label: "Node.js: EventEmitter", url: "https://nodejs.org/api/events.html#class-eventemitter" },
  starter: `type Listener = (...args: any[]) => void;

export class EventEmitter {
  on(name: string, listener: Listener) {}

  off(name: string, listener: Listener) {}

  once(name: string, listener: Listener) {}

  emit(name: string, ...args: any[]): boolean {
    return false;
  }
}

const bus = new EventEmitter();
bus.on("hello", (who: string) => console.log("hello", who));

export default function App() {
  return <button onClick={() => bus.emit("hello", "world")}>emit</button>;
}
`,
  tests: `import { test, expect, fn } from "./lcp";
import { EventEmitter } from "./App";

test("on 으로 등록한 리스너가 인자를 받아 실행된다", () => {
  const bus = new EventEmitter();
  const spy = fn();
  bus.on("save", spy);
  bus.emit("save", 1, "two");
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy).toHaveBeenCalledWith(1, "two");
});

test("등록한 순서대로 실행되고 다른 이벤트에는 반응하지 않는다", () => {
  const bus = new EventEmitter();
  const order: string[] = [];
  bus.on("a", () => order.push("first"));
  bus.on("a", () => order.push("second"));
  bus.on("b", () => order.push("other"));
  bus.emit("a");
  expect(order).toEqual(["first", "second"]);
});

test("emit 은 리스너가 있었는지 돌려준다", () => {
  const bus = new EventEmitter();
  expect(bus.emit("none")).toBe(false);
  bus.on("x", () => {});
  expect(bus.emit("x")).toBe(true);
});

test("off 는 그 리스너만 지운다", () => {
  const bus = new EventEmitter();
  const a = fn();
  const b = fn();
  bus.on("e", a);
  bus.on("e", b);
  bus.off("e", a);
  bus.emit("e");
  expect(a).toHaveBeenCalledTimes(0);
  expect(b).toHaveBeenCalledTimes(1);
});

test("once 리스너는 한 번만 실행된다", () => {
  const bus = new EventEmitter();
  const spy = fn();
  bus.once("e", spy);
  bus.emit("e", 1);
  bus.emit("e", 2);
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy).toHaveBeenCalledWith(1);
  expect(bus.emit("e")).toBe(false);
});

test("once 리스너도 원래 함수로 off 할 수 있다", () => {
  const bus = new EventEmitter();
  const spy = fn();
  bus.once("e", spy);
  bus.off("e", spy);
  bus.emit("e");
  expect(spy).toHaveBeenCalledTimes(0);
});

test("emit 도중 리스너가 지워져도 다른 리스너는 실행된다", () => {
  const bus = new EventEmitter();
  const after = fn();
  bus.once("e", () => {});
  bus.on("e", after);
  bus.emit("e");
  expect(after).toHaveBeenCalledTimes(1);
});
`,
  solution: basic,
  answers: [
    {
      label: "기본 구현",
      when: "20분 안에 on, off, once, emit 요구사항을 통과시켜야 할 때.",
      points: [
        "이벤트 이름마다 { listener, once } 항목 배열을 둔다. once 를 래퍼 함수로 감싸지 않아서 off(name, 원래 함수)로도 지울 수 있다.",
        "emit 은 배열을 복사한 뒤 돈다. 도는 중에 항목이 빠져도 인덱스가 밀려 다음 리스너를 건너뛰는 일이 없다.",
        "once 항목은 실행 전에 지운다. 리스너 안에서 같은 이벤트를 다시 emit 해도 두 번 실행되지 않는다.",
        "리스너 하나가 에러를 던지면 뒤의 리스너는 실행되지 않는다. Node 의 EventEmitter 도 같다.",
        "once 항목을 함수로 찾아 지워서, 같은 함수를 on 과 once 로 둘 다 등록하면 on 쪽이 지워진다. 면접에서는 이 한계를 짚고 실무 옵션으로 넘어간다.",
      ],
      code: basic,
    },
    {
      label: "실무 옵션",
      when: "여러 화면이 함께 쓰는 이벤트 버스를 만들 때, 또는 'once 와 on 에 같은 함수를 넣으면요?', '리스너가 에러를 던지면요?'라는 질문이 나올 때.",
      points: [
        "once 항목은 함수가 아니라 항목 자체로 지운다. 같은 함수를 on 과 once 로 둘 다 등록해도 once 쪽만 빠진다.",
        "리스너마다 try/catch 로 감싸 하나가 실패해도 나머지는 실행한다. 에러는 삼키지 않고 모두 실행한 뒤 던지며, 여러 개면 AggregateError 로 묶는다.",
        "on 과 once 는 해제 함수를 돌려준다. useEffect 에서 return bus.on(...) 한 줄로 정리할 수 있다.",
        "EventEmitter<{ save: [id: number] }> 처럼 이벤트별 인자 타입을 받는다. 타입 인자를 생략하면 아무 이름이나 받아서 기존 테스트도 그대로 통과한다.",
        "리스너가 모두 빠진 이름은 Map 에서 지운다. 이름이 동적으로 생기는 버스에서 빈 배열이 쌓이지 않는다.",
      ],
      code: practical,
    },
  ],
  followUps: [
    {
      question: "React 컴포넌트에서 이벤트 버스를 구독할 때 주의할 점은?",
      answer:
        "useEffect 안에서 구독하고 정리 함수에서 해제한다. 해제를 빠뜨리면 언마운트된 컴포넌트의 리스너가 남아 메모리를 잡고, StrictMode 개발 모드에서는 이펙트가 두 번 실행되어 리스너가 두 개 붙은 게 바로 드러난다. 리스너가 최신 state 를 읽어야 하면 deps 에 넣어 다시 구독하거나 ref 로 읽는다. 버스의 값을 화면에 그리는 거라면 useSyncExternalStore 가 더 맞다.",
    },
    {
      question: "emit 할 때 배열을 복사하지 않으면 어떤 버그가 생기나요?",
      answer:
        "once 리스너가 실행 중에 자기 항목을 지우면 뒤 항목들이 한 칸씩 당겨지는데 인덱스는 그대로 늘어나서 바로 다음 리스너를 건너뛴다. 반대로 리스너 안에서 on 으로 새 리스너를 추가하면 이번 emit 에서 실행되어 버린다. 복사본을 돌면 emit 을 시작한 시점의 리스너만 정확히 한 번씩 실행된다.",
    },
    {
      question: "Node 의 EventEmitter, 브라우저의 EventTarget 과 무엇이 다른가요?",
      answer:
        "Node EventEmitter 는 'error' 이벤트에 리스너가 없을 때 emit('error') 가 에러를 던지고, 한 이벤트의 리스너가 기본 10개를 넘으면 메모리 누수 경고를 낸다. EventTarget 은 같은 함수를 두 번 등록해도 한 번만 등록되고, 리스너가 던진 에러는 보고만 되고 다음 리스너는 계속 실행된다. 브라우저에서 의존성 없이 쓰려면 EventTarget 과 CustomEvent 로도 충분하다.",
    },
    {
      question: "리스너는 동기로 실행되나요?",
      answer:
        "동기다. emit 이 돌아올 때는 모든 리스너가 이미 실행된 뒤라서 순서가 보장되고 결과(true/false)를 바로 돌려줄 수 있다. 리스너가 async 함수면 emit 은 그 Promise 를 기다리지 않고, 그 안의 거부는 실무 옵션의 try/catch 로도 잡히지 않는다.",
    },
    {
      question: "off 를 부르는 방식과 on 이 돌려준 해제 함수를 부르는 방식은 무엇이 다른가요?",
      answer:
        "off 는 등록할 때 쓴 함수 참조가 있어야 해서, 인라인 화살표 함수로 등록하면 지울 방법이 없다. 해제 함수는 그 등록 항목을 클로저로 기억하므로 어떤 함수로 등록했든 정확히 그 등록 하나만 지운다. Redux 의 store.subscribe, Zustand 의 subscribe 도 해제 함수를 돌려주는 방식이다.",
    },
  ],
};
