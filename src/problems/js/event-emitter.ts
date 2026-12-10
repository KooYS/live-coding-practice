import type { Problem } from "../types";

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
  solution: `type Listener = (...args: any[]) => void;
type Entry = { listener: Listener; once: boolean };

export class EventEmitter {
  private events = new Map<string, Entry[]>();

  on(name: string, listener: Listener) {
    this.add(name, listener, false);
  }

  off(name: string, listener: Listener) {
    const entries = this.events.get(name);
    if (!entries) return;
    const index = entries.findIndex((entry) => entry.listener === listener);
    if (index !== -1) entries.splice(index, 1);
  }

  once(name: string, listener: Listener) {
    this.add(name, listener, true);
  }

  emit(name: string, ...args: any[]): boolean {
    const entries = this.events.get(name);
    if (!entries || entries.length === 0) return false;
    // Copy so that listeners removed during this emit do not shift the loop.
    for (const entry of [...entries]) {
      if (entry.once) this.off(name, entry.listener);
      entry.listener(...args);
    }
    return true;
  }

  private add(name: string, listener: Listener, once: boolean) {
    if (!this.events.has(name)) this.events.set(name, []);
    this.events.get(name)!.push({ listener, once });
  }
}

const bus = new EventEmitter();
bus.on("hello", (who: string) => console.log("hello", who));

export default function App() {
  return <button onClick={() => bus.emit("hello", "world")}>emit</button>;
}
`,
};
