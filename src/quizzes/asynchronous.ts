import type { Quiz } from "./types";

const Q = "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.";

export const asynchronous: Quiz[] = [
  {
    id: "async-promise-chain",
    title: "Promise 체인과 오류 전달",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: Q,
    code: `Promise.resolve(1)
  .then((value) => {
    console.log(value);
    return value + 1;
  })
  .then((value) => {
    console.log(value);
    throw new Error("실패");
  })
  .then(() => console.log("건너뜀"))
  .catch((error) => {
    console.log(error.message);
    return 10;
  })
  .then((value) => console.log(value))
  .finally(() => console.log("끝"));`,
    output: ["1", "2", "실패", "10", "끝"],
    explanation: [
      "then 콜백이 돌려준 값이 다음 then 으로 넘어갑니다.",
      "중간에 오류가 나면 그 뒤의 then 은 건너뛰고 가장 가까운 catch 로 갑니다.",
      "catch 가 값을 돌려주면 체인은 다시 정상 상태가 됩니다. 그래서 catch 뒤의 then 이 10 을 받습니다. finally 는 성공과 실패에 상관없이 실행됩니다.",
    ],
    reference: {
      label: "MDN: Using promises",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises",
    },
  },
  {
    id: "async-promise-combinators",
    title: "Promise.all, race, allSettled, any",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: Q,
    code: `const ok = (value, ms) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));
const fail = (message, ms) =>
  new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms));

(async () => {
  console.log((await Promise.all([ok("a", 30), ok("b", 10)])).join(""));
  console.log(await Promise.race([ok("a", 30), ok("b", 10)]));

  try {
    await Promise.all([ok("a", 10), fail("x", 20)]);
  } catch (error) {
    console.log(error.message);
  }

  const settled = await Promise.allSettled([ok("a", 10), fail("x", 20)]);
  console.log(settled.map((result) => result.status).join(","));

  console.log(await Promise.any([fail("x", 10), ok("c", 20)]));
})();`,
    output: ["ab", "b", "x", "fulfilled,rejected", "c"],
    explanation: [
      "all 은 모두 성공해야 하고, 결과는 끝난 순서가 아니라 넘긴 순서로 옵니다. 하나라도 실패하면 곧바로 실패합니다.",
      "race 는 성공이든 실패든 가장 먼저 끝난 것의 결과를 따릅니다.",
      "allSettled 는 실패가 있어도 끝까지 기다려 각각의 상태를 알려 줍니다. 일부 실패를 허용하는 화면에 씁니다.",
      "any 는 실패는 무시하고 가장 먼저 성공한 값을 돌려줍니다.",
    ],
    reference: {
      label: "MDN: Promise concurrency",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise#promise_concurrency",
    },
  },
  {
    id: "async-await-in-loop",
    title: "반복문 안의 await: 차례로, 동시에",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 글자를 한 줄에 하나씩 차례로 쓰세요.",
    code: `const wait = (label, ms) =>
  new Promise((resolve) =>
    setTimeout(() => {
      console.log(label);
      resolve(label);
    }, ms)
  );

(async () => {
  for (const [label, ms] of [["A", 30], ["B", 10]]) {
    await wait(label, ms);
  }

  await Promise.all([wait("C", 30), wait("D", 10)]);

  [["E", 30], ["F", 10]].forEach(async ([label, ms]) => {
    await wait(label, ms);
  });
  console.log("G");
})();`,
    output: ["A", "B", "D", "C", "G", "F", "E"],
    explanation: [
      "for...of 안의 await 는 하나가 끝나야 다음을 시작합니다. A 가 더 오래 걸려도 A, B 순서입니다.",
      "Promise.all 은 둘을 동시에 시작하므로 빨리 끝나는 D 가 먼저 찍힙니다.",
      "forEach 는 콜백이 돌려준 Promise 를 기다리지 않습니다. 콜백들을 시작만 하고 곧바로 다음 줄로 가서 G 가 먼저 찍히고, 그 뒤 F, E 가 끝나는 순서대로 찍힙니다.",
    ],
  },
  {
    id: "async-error-handling",
    title: "async 함수의 오류는 await 해야 잡힌다",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 숫자를 한 줄에 하나씩 차례로 쓰세요.",
    code: `async function load() {
  throw new Error("실패");
}

function run() {
  try {
    load().catch(() => console.log("5"));
    console.log("1");
  } catch {
    console.log("2");
  }
}

async function runWithAwait() {
  try {
    await load();
    console.log("3");
  } catch {
    console.log("4");
  }
}

run();
runWithAwait();
console.log("6");`,
    output: ["1", "6", "5", "4"],
    explanation: [
      "async 함수 안에서 던진 오류는 예외로 튀어나오지 않고, 실패한 Promise 로 돌아옵니다. 그래서 run 의 try...catch 는 아무것도 잡지 못하고 1 이 찍힙니다.",
      "await 를 붙여야 Promise 의 실패가 예외로 바뀌어 catch 로 갑니다.",
      "실패를 처리하는 콜백은 마이크로태스크라서 동기 코드 6 이 끝난 뒤에 등록한 순서대로 5, 4 가 찍힙니다.",
    ],
  },
  {
    id: "async-blocked-timers",
    title: "오래 걸리는 동기 코드와 타이머",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `const start = Date.now();

setTimeout(() => {
  const late = Date.now() - start >= 30;
  console.log("A " + late);
}, 10);

// 30ms 동안 아무것도 하지 않고 붙잡아 둔다.
while (Date.now() - start < 30) {}

Promise.resolve().then(() => console.log("B"));
console.log("C");`,
    output: ["C", "B", "A true"],
    explanation: [
      "타이머 콜백은 정해진 시간이 지났더라도 지금 실행 중인 동기 코드가 끝나야 실행됩니다. 10ms 타이머지만 30ms 동안 붙잡혀 있어서 30ms 가 지난 뒤에야 실행됩니다.",
      "setTimeout 의 시간은 정확한 실행 시각이 아니라 최소 대기 시간입니다.",
      "타이머가 이미 만료돼 기다리고 있어도, 동기 코드 C 와 마이크로태스크 B 가 먼저입니다.",
    ],
  },
  {
    id: "async-promise-executor",
    title: "Promise 생성자 안의 코드는 언제 실행될까",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 숫자를 한 줄에 하나씩 차례로 쓰세요.",
    code: `console.log("1");

const p = new Promise((resolve) => {
  console.log("2");
  resolve("5");
  console.log("3");
});

p.then((value) => console.log(value));
console.log("4");`,
    output: ["1", "2", "3", "4", "5"],
    explanation: [
      "new Promise 에 넘긴 함수는 생성자 안에서 곧바로, 동기로 실행됩니다. 그래서 2 가 4 보다 먼저입니다.",
      "resolve 를 불러도 함수가 거기서 끝나지 않습니다. 3 도 그대로 찍힙니다.",
      "then 콜백은 이미 이행된 Promise 라도 마이크로태스크로 실행되므로, 동기 코드 4 가 끝난 뒤에 5 가 찍힙니다.",
    ],
    reference: {
      label: "MDN: Promise() constructor",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/Promise",
    },
  },
  {
    id: "async-await-value",
    title: "Promise 가 아닌 값을 await 하면",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `async function one() {
  return 1;
}

async function run() {
  console.log("a1");
  await null;
  console.log("a2");
}

console.log(one() instanceof Promise);
run();
Promise.resolve().then(() => console.log("then"));
console.log("sync");`,
    output: ["true", "a1", "sync", "a2", "then"],
    explanation: [
      "async 함수는 무엇을 return 하든 항상 Promise 를 돌려줍니다. return 1 은 1 로 이행된 Promise 가 됩니다.",
      "await 뒤의 값이 Promise 가 아니어도 바로 이어서 실행하지 않습니다. 나머지 코드는 마이크로태스크로 미뤄지므로 sync 가 a2 보다 먼저입니다.",
      "a2 의 마이크로태스크가 then 콜백보다 먼저 등록됐으므로 a2, then 순서입니다.",
    ],
    reference: {
      label: "MDN: await",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await",
    },
  },
  {
    id: "async-chain-interleave",
    title: "두 Promise 체인은 번갈아 실행된다",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `Promise.resolve()
  .then(() => console.log("A1"))
  .then(() => console.log("A2"))
  .then(() => console.log("A3"));

Promise.resolve()
  .then(() => console.log("B1"))
  .then(() => console.log("B2"));`,
    output: ["A1", "B1", "A2", "B2", "A3"],
    explanation: [
      "then 콜백은 앞 단계가 끝나야 마이크로태스크 큐에 들어갑니다. 처음에는 A1 과 B1 만 큐에 있습니다.",
      "A1 이 끝나면 A2 가 큐의 맨 뒤, B1 다음에 들어갑니다. 그래서 체인 하나를 끝까지 실행하지 않고 두 체인이 한 단계씩 번갈아 실행됩니다.",
    ],
  },
  {
    id: "async-return-promise-in-then",
    title: "then 에서 Promise 를 돌려주면 늦어진다",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `Promise.resolve()
  .then(() => {
    console.log("A");
    return Promise.resolve();
  })
  .then(() => console.log("A done"));

Promise.resolve()
  .then(() => console.log("B1"))
  .then(() => console.log("B2"))
  .then(() => console.log("B3"))
  .then(() => console.log("B4"));`,
    output: ["A", "B1", "B2", "B3", "A done", "B4"],
    explanation: [
      "then 콜백이 일반 값을 돌려주면 다음 then 은 바로 다음 차례에 실행됩니다. 그런데 Promise(thenable)를 돌려주면, 그 Promise 의 then 을 부르는 작업과 결과를 넘겨받는 작업이 마이크로태스크로 하나씩 더 끼어듭니다.",
      "그래서 A done 은 두 단계 늦어져 B3 다음에 찍힙니다. 실무에서 이 순서에 기대는 코드는 쓰지 말아야 하지만, Promise 를 돌려주면 그만큼 비용이 든다는 점은 알아 둘 만합니다.",
    ],
    reference: {
      label: "MDN: Promise.prototype.then()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/then",
    },
  },
  {
    id: "async-abort-controller",
    title: "AbortController 로 비동기 작업 취소하기",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.",
    code: `function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => resolve("완료"), ms);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      reject(signal.reason);
    });
  });
}

const controller = new AbortController();
controller.signal.addEventListener("abort", () => console.log("abort 이벤트"));

wait(100, controller.signal)
  .then((value) => console.log(value))
  .catch((error) => console.log(error.name));

console.log(controller.signal.aborted);
controller.abort();
console.log(controller.signal.aborted);`,
    output: ["false", "abort 이벤트", "true", "AbortError"],
    explanation: [
      "abort() 를 부르면 abort 이벤트가 그 자리에서 동기로 발생합니다. 그래서 abort 이벤트가 두 번째 aborted 출력보다 먼저 찍힙니다.",
      "이유를 넘기지 않으면 signal.reason 은 이름이 AbortError 인 DOMException 입니다. reject 는 동기로 일어나지만 catch 콜백은 마이크로태스크라서 맨 마지막에 찍힙니다.",
      "fetch(url, { signal }) 도 같은 방식으로 취소됩니다. React 에서는 이펙트의 정리 함수에서 abort() 를 불러, 이전 요청의 응답이 늦게 도착해 최신 결과를 덮어쓰는 문제를 막습니다.",
    ],
    reference: {
      label: "MDN: AbortController",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortController",
    },
  },
  {
    id: "async-promise-finally",
    title: "Promise 의 finally 는 값을 바꾸지 않는다",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: Q,
    code: `async function main() {
  const value = await Promise.resolve("값").finally(() => "무시됨");
  console.log(value);

  try {
    await Promise.reject(new Error("원래 오류")).finally(() => {
      console.log("정리");
    });
  } catch (error) {
    console.log(error.message);
  }

  try {
    await Promise.reject(new Error("원래 오류")).finally(() => {
      throw new Error("finally 오류");
    });
  } catch (error) {
    console.log(error.message);
  }
}

main();`,
    output: ["값", "정리", "원래 오류", "finally 오류"],
    explanation: [
      "finally 콜백은 인자를 받지 않고, 돌려준 값도 무시됩니다. 앞의 결과(성공 값이나 오류)가 그대로 다음으로 넘어갑니다. 로딩 표시를 끄는 것처럼 성공과 실패에 공통인 정리 작업에 씁니다.",
      "예외는 하나 있습니다. finally 안에서 오류를 던지거나 거부되는 Promise 를 돌려주면, 원래 결과 대신 그 오류가 다음으로 넘어갑니다.",
    ],
    reference: {
      label: "MDN: Promise.prototype.finally",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/finally",
    },
  },
  {
    id: "async-all-fail-fast",
    title: "Promise.all 이 실패해도 나머지는 계속 돈다",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: Q,
    code: `const wait = (ms, label, fail) =>
  new Promise((resolve, reject) =>
    setTimeout(() => {
      console.log(label + " 끝");
      fail ? reject(new Error(label)) : resolve(label);
    }, ms)
  );

Promise.all([wait(30, "A"), wait(10, "B", true), wait(20, "C")])
  .then((values) => console.log("성공 " + values.length))
  .catch((error) => console.log("실패 " + error.message));`,
    output: ["B 끝", "실패 B", "C 끝", "A 끝"],
    explanation: [
      "Promise.all 은 하나라도 거부되면 다른 작업을 기다리지 않고 바로 거부됩니다. 그래서 10ms 뒤 B 가 실패하자마자 catch 가 실행됩니다.",
      "하지만 이미 시작한 A 와 C 의 작업이 취소되지는 않습니다. Promise 에는 취소 기능이 없어서 타이머는 그대로 돌고 로그도 찍힙니다. 실제로 멈추려면 AbortController 같은 수단이 따로 필요합니다.",
      "모든 결과를 받아 보고 싶다면 Promise.allSettled 를 씁니다.",
    ],
    reference: {
      label: "MDN: Promise.all",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all",
    },
  },
  {
    id: "async-then-second-arg",
    title: "then 의 둘째 인자와 catch 의 차이",
    category: "비동기와 이벤트 루프",
    kind: "output",
    question: Q,
    code: `Promise.resolve(1)
  .then(
    () => {
      throw new Error("성공 콜백의 오류");
    },
    (error) => console.log("둘째 인자: " + error.message)
  )
  .catch((error) => console.log("catch: " + error.message));

Promise.reject(new Error("거부"))
  .then(
    () => console.log("성공"),
    (error) => {
      console.log("둘째 인자: " + error.message);
      return "복구";
    }
  )
  .then((value) => console.log("다음 then: " + value));`,
    output: ["둘째 인자: 거부", "catch: 성공 콜백의 오류", "다음 then: 복구"],
    explanation: [
      "then(성공, 실패) 의 실패 콜백은 앞 Promise 의 거부만 받습니다. 같은 then 의 성공 콜백에서 난 오류는 잡지 못하고 다음 catch 로 넘어갑니다.",
      "실패 콜백이 값을 돌려주면 체인은 복구되어 다음 then 은 성공으로 이어집니다. catch 도 마찬가지입니다.",
      "두 체인은 마이크로태스크 단위로 번갈아 진행됩니다. 첫 단계에서 첫째 체인은 오류만 던지고 아무것도 찍지 않아, 둘째 체인의 로그가 먼저 나옵니다.",
    ],
    reference: {
      label: "MDN: Promise.prototype.then",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/then",
    },
  },
  {
    id: "async-request-animation-frame",
    title: "requestAnimationFrame 은 언제 실행될까",
    category: "비동기와 이벤트 루프",
    kind: "choice",
    question: "requestAnimationFrame(callback) 에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "마이크로태스크라서 현재 코드가 끝나면 Promise 콜백보다 먼저 실행된다",
      "브라우저가 다음 화면을 그리기 직전에 실행되고, 보통 화면 주사율에 맞춰 호출된다",
      "setTimeout(callback, 16) 과 완전히 같다",
      "탭이 백그라운드에 있어도 같은 빈도로 계속 실행된다",
    ],
    answer: 1,
    explanation: [
      "requestAnimationFrame 콜백은 브라우저가 스타일과 레이아웃을 계산하고 그리기 직전에 실행됩니다. 60Hz 화면이면 대략 1초에 60번입니다.",
      "setTimeout 은 화면 갱신 시점과 맞지 않아서, 한 프레임에 두 번 실행되거나 건너뛰며 애니메이션이 끊길 수 있습니다.",
      "마이크로태스크가 아니므로 Promise 콜백이 모두 끝난 뒤에 실행됩니다. 백그라운드 탭에서는 브라우저가 호출을 멈추거나 크게 줄여 전력을 아낍니다.",
    ],
    reference: {
      label: "MDN: requestAnimationFrame",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame",
    },
  },
];
