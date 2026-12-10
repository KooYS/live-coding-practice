import type { Quiz } from "./types";

const Q = "콘솔에 찍히는 값을 한 줄에 하나씩 차례로 쓰세요.";

export const javascript: Quiz[] = [
  {
    id: "js-hoisting",
    title: "호이스팅: var, function, let",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(typeof a);
console.log(typeof b);
try {
  console.log(c);
} catch (error) {
  console.log(error.name);
}

var a = 1;
function b() {}
let c = 3;`,
    output: ["undefined", "function", "ReferenceError"],
    explanation: [
      "var 선언은 범위 맨 위로 끌어올려지지만 값 대입은 제자리에 남습니다. 그래서 대입 전의 a 는 undefined 입니다.",
      "함수 선언문은 함수 전체가 끌어올려져서 선언보다 앞에서도 쓸 수 있습니다.",
      "let 과 const 도 끌어올려지지만, 선언 줄에 닿기 전까지는 접근할 수 없는 구간(TDZ)에 있습니다. 그 구간에서 읽으면 ReferenceError 가 납니다.",
    ],
    reference: {
      label: "MDN: Hoisting",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/Hoisting",
    },
  },
  {
    id: "js-coercion",
    title: "형 변환과 동등 비교",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(1 + "2");
console.log("3" - 1);
console.log(0 == "");
console.log(null == undefined);
console.log(null === undefined);
console.log(NaN === NaN);`,
    output: ["12", "2", "true", "true", "false", "false"],
    explanation: [
      "+ 는 한쪽이 문자열이면 이어 붙이기가 됩니다. - 는 숫자 연산뿐이라 문자열을 숫자로 바꿉니다.",
      "== 는 타입이 다르면 변환한 뒤 비교합니다. 빈 문자열은 숫자 0 이 되어 0 == \"\" 는 true 입니다. null 과 undefined 는 서로만 == 로 같습니다.",
      "=== 는 변환하지 않습니다. NaN 은 자기 자신과도 같지 않으므로 Number.isNaN 으로 확인합니다.",
    ],
    reference: {
      label: "MDN: Equality comparisons and sameness",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness",
    },
  },
  {
    id: "js-truthy-typeof",
    title: "truthy 값과 typeof",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const values = [0, "0", "", [], {}, null, NaN];

console.log(values.filter(Boolean).length);
console.log(typeof null);
console.log(typeof []);
console.log(Array.isArray([]));`,
    output: ["3", "object", "object", "true"],
    explanation: [
      "falsy 값은 false, 0, 빈 문자열, null, undefined, NaN 정도뿐입니다. 문자열 \"0\", 빈 배열, 빈 객체는 모두 truthy 라서 3개가 남습니다.",
      "typeof null 이 object 인 것은 오래된 언어 결함입니다. null 확인은 value === null 로 합니다.",
      "배열도 typeof 로는 object 입니다. 배열인지는 Array.isArray 로 확인합니다.",
    ],
  },
  {
    id: "js-shallow-copy",
    title: "얕은 복사와 깊은 복사",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const original = { name: "A", tags: ["x"] };

const copy = { ...original };
copy.name = "B";
copy.tags.push("y");

console.log(original.name);
console.log(original.tags.length);

const deep = structuredClone(original);
deep.tags.push("z");

console.log(original.tags.length);
console.log(original === copy);`,
    output: ["A", "2", "2", "false"],
    explanation: [
      "전개 연산자는 한 단계만 복사합니다. name 은 값이 복사되어 원본과 무관하지만, tags 는 같은 배열을 함께 가리킵니다. 그래서 copy.tags.push 가 원본에도 보입니다.",
      "structuredClone 은 안쪽까지 새로 만듭니다. deep 을 바꿔도 원본은 그대로입니다.",
      "React 에서 중첩된 state 를 바꿀 때 바뀌는 경로의 객체를 단계마다 새로 만들어야 하는 이유가 이것입니다.",
    ],
    reference: {
      label: "MDN: Shallow copy",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/Shallow_copy",
    },
  },
  {
    id: "js-array-mutation",
    title: "원본을 바꾸는 배열 메서드",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const numbers = [3, 1, 10, 2];
const sorted = numbers.sort();

console.log(sorted.join(","));
console.log(numbers === sorted);
console.log(numbers.toSorted((a, b) => a - b).join(","));
console.log(numbers.join(","));`,
    output: ["1,10,2,3", "true", "1,2,3,10", "1,10,2,3"],
    explanation: [
      "sort 는 비교 함수가 없으면 값을 문자열로 바꿔 비교합니다. 그래서 10 이 2 보다 앞에 옵니다. 숫자는 (a, b) => a - b 를 넘겨야 합니다.",
      "sort 는 원본 배열을 바꾸고 그 배열을 그대로 돌려줍니다. numbers 와 sorted 는 같은 배열입니다. reverse, splice, push 도 원본을 바꿉니다.",
      "toSorted 는 새 배열을 돌려주고 원본은 그대로 둡니다. map, filter, slice 도 마찬가지입니다.",
    ],
    reference: {
      label: "MDN: Array.prototype.sort()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort",
    },
  },
  {
    id: "js-closure-counter",
    title: "클로저: 함수가 기억하는 변수",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function createCounter() {
  let count = 0;
  return {
    increase: () => ++count,
    get: () => count,
  };
}

const a = createCounter();
const b = createCounter();

a.increase();
a.increase();
b.increase();

console.log(a.get());
console.log(b.get());

const { get } = a;
console.log(get());`,
    output: ["2", "1", "2"],
    explanation: [
      "createCounter 를 부를 때마다 새 count 변수가 생깁니다. a 와 b 의 함수들은 각자 자기 count 를 기억하므로 서로 영향을 주지 않습니다.",
      "get 은 this 를 쓰지 않고 바깥 변수 count 를 직접 봅니다. 그래서 객체에서 떼어 내 호출해도 그대로 동작합니다.",
      "바깥에서 count 를 직접 바꿀 방법은 없습니다. 클로저로 값을 숨기는 전형적인 방법입니다.",
    ],
    reference: {
      label: "MDN: Closures",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
    },
  },
  {
    id: "js-prototype",
    title: "프로토타입 체인과 메서드 찾기",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `class Animal {
  speak() {
    return "...";
  }
  describe() {
    return "나는 " + this.speak();
  }
}

class Dog extends Animal {
  speak() {
    return "멍";
  }
}

const dog = new Dog();

console.log(dog.describe());
console.log(Object.hasOwn(dog, "speak"));
console.log(dog instanceof Animal);

dog.speak = () => "왈";
console.log(dog.describe());`,
    output: ["나는 멍", "false", "true", "나는 왈"],
    explanation: [
      "describe 는 Animal 에 있지만 this 는 dog 입니다. this.speak 는 dog 자신, Dog.prototype, Animal.prototype 순서로 찾으므로 Dog 의 speak 가 먼저 걸립니다.",
      "클래스의 메서드는 인스턴스가 아니라 프로토타입에 있습니다. 그래서 hasOwn 은 false 입니다.",
      "인스턴스에 같은 이름의 속성을 직접 넣으면 프로토타입보다 먼저 발견됩니다.",
    ],
    reference: {
      label: "MDN: Inheritance and the prototype chain",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain",
    },
  },
  {
    id: "js-const-freeze",
    title: "const 와 Object.freeze",
    category: "JavaScript 기초",
    kind: "output",
    question: "strict 모드가 아닌 일반 스크립트입니다. " + Q,
    code: `const list = [1, 2];
list.push(3);
console.log(list.length);

try {
  list = [];
} catch (error) {
  console.log(error.name);
}

const frozen = Object.freeze({ inner: { n: 1 } });
frozen.inner.n = 2;
frozen.extra = true;

console.log(frozen.inner.n);
console.log("extra" in frozen);`,
    output: ["3", "TypeError", "2", "false"],
    explanation: [
      "const 는 변수에 다른 값을 다시 넣는 것만 막습니다. 가리키는 배열이나 객체의 내용은 바꿀 수 있습니다.",
      "Object.freeze 는 객체의 내용 변경을 막지만 한 단계만 얼립니다. 안쪽 객체 inner 는 여전히 바꿀 수 있습니다.",
      "얼린 객체에 속성을 추가하면 일반 모드에서는 조용히 무시되고, strict 모드에서는 TypeError 가 납니다.",
    ],
  },
  {
    id: "js-destructuring-defaults",
    title: "구조 분해 기본값과 ??, ||",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function greet({ name = "손님", age } = {}) {
  return name + ":" + age;
}

console.log(greet());
console.log(greet({ name: undefined, age: 3 }));
console.log(greet({ name: null }));

const [first, , third = "c"] = ["a", "b"];
console.log(first + third);

console.log(0 ?? "x");
console.log(0 || "x");`,
    output: ["손님:undefined", "손님:3", "null:undefined", "ac", "0", "x"],
    explanation: [
      "기본값은 값이 undefined 일 때만 쓰입니다. null 은 값이 있는 것으로 보아 기본값이 적용되지 않습니다.",
      "매개변수 뒤의 = {} 덕분에 인자 없이 불러도 오류가 나지 않습니다.",
      "?? 는 null 과 undefined 일 때만 오른쪽 값을 씁니다. || 는 0 이나 빈 문자열 같은 falsy 값에서도 오른쪽 값을 씁니다. 0 이 유효한 값이면 ?? 를 써야 합니다.",
    ],
  },
  {
    id: "js-map-parseint",
    title: "map 에 넘긴 콜백의 인자",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(["1", "2", "3"].map(parseInt).join(","));
console.log(["1", "2", "3"].map(Number).join(","));
console.log(["1", "2", "3"].map((value) => parseInt(value, 10)).join(","));`,
    output: ["1,NaN,NaN", "1,2,3", "1,2,3"],
    explanation: [
      "map 은 콜백에 (값, 인덱스, 배열) 을 넘깁니다. parseInt 의 둘째 인자는 진법이라서 parseInt(\"2\", 1), parseInt(\"3\", 2) 가 되어 NaN 이 나옵니다. 진법 0 은 10진법으로 처리됩니다.",
      "Number 는 인자를 하나만 쓰므로 문제가 없습니다.",
      "함수를 그대로 콜백으로 넘길 때는 그 함수가 인자를 몇 개 받는지 확인해야 합니다. 화살표 함수로 감싸면 안전합니다.",
    ],
  },
  {
    id: "js-number-precision",
    title: "숫자의 정밀도",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(0.1 + 0.2 === 0.3);
console.log((0.1 + 0.2).toFixed(2));
console.log(typeof (0.1 + 0.2).toFixed(2));
console.log(9007199254740992 === 9007199254740993);
console.log(Number("12px"));
console.log(parseInt("12px"));`,
    output: ["false", "0.30", "string", "true", "NaN", "12"],
    explanation: [
      "숫자는 2진 부동소수점이라 0.1 + 0.2 는 0.30000000000000004 입니다. 돈 계산은 원 단위 정수로 하거나 비교할 때 오차를 허용해야 합니다.",
      "toFixed 는 숫자가 아니라 문자열을 돌려줍니다.",
      "2의 53제곱을 넘는 정수는 정확히 표현하지 못합니다. 큰 ID 는 문자열이나 BigInt 로 다룹니다.",
      "Number 는 전체가 숫자여야 하고, parseInt 는 앞에서부터 읽을 수 있는 만큼만 읽습니다.",
    ],
  },
  {
    id: "js-try-finally",
    title: "try, catch, finally 의 실행 순서",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function first() {
  try {
    return "try";
  } finally {
    console.log("finally");
  }
}

function second() {
  try {
    throw new Error("x");
  } catch {
    return "catch";
  } finally {
    return "finally 의 값";
  }
}

console.log(first());
console.log(second());`,
    output: ["finally", "try", "finally 의 값"],
    explanation: [
      "finally 는 try 에서 return 을 해도 함수가 값을 돌려주기 직전에 실행됩니다. 그래서 finally 가 먼저 찍히고 그다음 try 가 찍힙니다.",
      "finally 안에서 return 하면 try 나 catch 의 return 값을 덮어씁니다. 헷갈리기 쉬워 finally 에서는 return 하지 않는 것이 좋습니다.",
      "finally 는 로딩 표시 끄기, 리소스 정리처럼 성공과 실패 모두에서 해야 할 일에 씁니다.",
    ],
  },
  {
    id: "js-object-is",
    title: "NaN, -0 그리고 Object.is",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(Object.is(NaN, NaN));
console.log(0 === -0);
console.log(Object.is(0, -0));
console.log([NaN].indexOf(NaN));
console.log([NaN].includes(NaN));`,
    output: ["true", "true", "false", "-1", "true"],
    explanation: [
      "=== 는 NaN 을 자기 자신과도 다르다고 보고, 0 과 -0 은 같다고 봅니다. Object.is 는 이 두 경우만 반대로 판단하고 나머지는 === 와 같습니다.",
      "indexOf 는 === 로 찾기 때문에 NaN 을 찾지 못해 -1 입니다. includes 는 SameValueZero 비교를 써서 NaN 을 찾습니다.",
      "React 가 state 와 의존성 배열을 비교할 때 쓰는 것이 Object.is 입니다.",
    ],
    reference: {
      label: "MDN: Object.is()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is",
    },
  },
  {
    id: "js-getter-setter",
    title: "클래스 필드와 getter, setter",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `class Temperature {
  unit = "C";
  #celsius = 0;

  get fahrenheit() {
    return this.#celsius * 9 / 5 + 32;
  }

  set fahrenheit(value) {
    this.#celsius = (value - 32) * 5 / 9;
  }
}

const t = new Temperature();
console.log(t.fahrenheit);
t.fahrenheit = 212;
console.log(t.fahrenheit);
console.log(Object.keys(t).join(","));
console.log("fahrenheit" in t, t.hasOwnProperty("fahrenheit"));`,
    output: ["32", "212", "unit", "true false"],
    explanation: [
      "getter 와 setter 는 속성처럼 읽고 쓰지만 실제로는 함수가 실행됩니다. 값을 대입하면 setter 가 #celsius 를 바꾸고, 다시 읽으면 getter 가 계산합니다.",
      "클래스 필드(unit = \"C\")는 인스턴스마다 만들어지는 자기 속성입니다. # 으로 시작하는 private 필드는 Object.keys 에도 나오지 않고 클래스 밖에서 접근할 수 없습니다.",
      "getter 와 setter 는 프로토타입에 있습니다. 그래서 in 은 프로토타입 체인까지 찾아 true 이고, hasOwnProperty 는 false 입니다.",
    ],
    reference: {
      label: "MDN: Classes",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes",
    },
  },
  {
    id: "js-call-apply-bind",
    title: "call, apply, bind 의 차이",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function introduce(greeting, mark) {
  return greeting + ", " + this.name + mark;
}

const kim = { name: "Kim" };

console.log(introduce.call(kim, "안녕", "!"));
console.log(introduce.apply(kim, ["Hi", "?"]));

const hello = introduce.bind(kim, "Hello");
console.log(hello("."));

console.log(Math.max.apply(null, [3, 7, 5]));`,
    output: ["안녕, Kim!", "Hi, Kim?", "Hello, Kim.", "7"],
    explanation: [
      "call 과 apply 는 this 를 정해서 함수를 바로 호출합니다. call 은 인자를 하나씩, apply 는 배열로 넘깁니다.",
      "bind 는 호출하지 않고 this 가 고정된 새 함수를 돌려줍니다. 뒤에 넘긴 인자도 미리 채워 둘 수 있어서 hello 는 greeting 이 \"Hello\" 로 고정된 함수입니다.",
      "apply 로 배열을 인자 목록처럼 펼치던 코드는 요즘은 Math.max(...arr) 처럼 전개 문법으로 씁니다.",
    ],
    reference: {
      label: "MDN: Function.prototype.bind()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind",
    },
  },
  {
    id: "js-spread-rest",
    title: "전개 문법과 나머지 매개변수",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function sum(first, ...rest) {
  console.log(first, rest.length);
}

sum(1, 2, 3);
sum();

const base = { a: 1, b: 2 };
console.log(JSON.stringify({ ...base, b: 3 }));
console.log(JSON.stringify({ b: 3, ...base }));

const { a, ...others } = { a: 1, b: 2, c: 3 };
console.log(JSON.stringify(others));
console.log(sum.length);`,
    output: ["1 2", "undefined 0", '{"a":1,"b":3}', '{"b":2,"a":1}', '{"b":2,"c":3}', "1"],
    explanation: [
      "나머지 매개변수는 남은 인자를 항상 배열로 모읍니다. 인자가 없어도 undefined 가 아니라 빈 배열입니다.",
      "객체 전개는 뒤에 쓴 속성이 앞의 값을 덮어씁니다. { b: 3, ...base } 는 b 가 2 로 덮어써지지만, 속성의 자리는 처음 생긴 위치에 남아 b 가 먼저 나옵니다.",
      "함수의 length 는 기본값이나 나머지 매개변수 앞까지의 개수라서 1 입니다.",
    ],
    reference: {
      label: "MDN: Spread syntax",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax",
    },
  },
  {
    id: "js-optional-chaining",
    title: "옵셔널 체이닝 ?. 은 어디까지 멈출까",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const user = {
  profile: null,
  getName() {
    return "Lee";
  },
};

console.log(user.profile?.name);
console.log(user.profile?.name.first);
console.log(user.getAge?.());
console.log(user.getName?.());

try {
  console.log(user.address.city);
} catch (error) {
  console.log(error.name);
}`,
    output: ["undefined", "undefined", "undefined", "Lee", "TypeError"],
    explanation: [
      "?. 왼쪽이 null 이나 undefined 이면 그 자리에서 멈추고 undefined 를 돌려줍니다. 뒤에 이어진 .first 까지 통째로 건너뛰므로 오류가 나지 않습니다.",
      "함수 호출에도 ?.() 를 쓸 수 있습니다. 메서드가 없으면 호출하지 않고 undefined 입니다.",
      "?. 없이 undefined 의 속성을 읽으면 TypeError 가 납니다. 다만 ?. 를 모든 곳에 붙이면 있어야 할 값이 없는 버그를 숨기니, 정말 없을 수 있는 값에만 씁니다.",
    ],
    reference: {
      label: "MDN: Optional chaining",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining",
    },
  },
  {
    id: "js-generator",
    title: "제너레이터는 언제 실행될까",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function* numbers() {
  console.log("start");
  yield 1;
  console.log("after 1");
  yield 2;
  return 3;
}

const it = numbers();
console.log("created");
console.log(it.next().value);
console.log(it.next().value);
console.log(JSON.stringify(it.next()));
console.log([...numbers()].join(","));`,
    output: ["created", "start", "1", "after 1", "2", '{"value":3,"done":true}', "start", "after 1", "1,2"],
    explanation: [
      "제너레이터 함수를 호출해도 본문은 실행되지 않고 이터레이터만 돌아옵니다. 그래서 created 가 start 보다 먼저입니다.",
      "next() 를 부를 때마다 다음 yield 까지만 실행하고 멈춥니다. return 값은 done: true 와 함께 한 번 나옵니다.",
      "전개 문법과 for...of 는 done 이 true 가 되면 멈추고 그때의 값은 버립니다. 그래서 3 은 빠지고 1,2 만 남습니다.",
    ],
    reference: {
      label: "MDN: Iterators and generators",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Iterators_and_generators",
    },
  },
  {
    id: "js-reduce",
    title: "reduce 와 초기값",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log([1, 2, 3].reduce((acc, n) => acc + n));
console.log([1, 2, 3].reduce((acc, n) => acc + n, ""));
console.log([[1], [2, 3]].reduce((acc, n) => acc.concat(n), []).length);

try {
  [].reduce((acc, n) => acc + n);
} catch (error) {
  console.log(error.name);
}

console.log([].reduce((acc, n) => acc + n, 0));`,
    output: ["6", "123", "3", "TypeError", "0"],
    explanation: [
      "초기값이 없으면 첫 요소가 초기값이 되고 둘째 요소부터 콜백을 부릅니다. 초기값을 \"\" 로 주면 문자열 이어 붙이기가 됩니다.",
      "빈 배열에 초기값 없이 reduce 를 부르면 시작할 값이 없어 TypeError 가 납니다. 서버에서 받은 목록이 비어 있을 때 흔히 터지는 오류라서 초기값은 항상 넘기는 편이 안전합니다.",
    ],
    reference: {
      label: "MDN: Array.prototype.reduce()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce",
    },
  },
  {
    id: "js-object-key-order",
    title: "객체의 키 순서",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const obj = { b: 1, 2: "two", a: 2, 1: "one", "-1": "minus" };
console.log(Object.keys(obj).join(","));

const map = new Map([["b", 1], [2, "two"], ["a", 2], [1, "one"]]);
console.log([...map.keys()].join(","));`,
    output: ["1,2,b,a,-1", "b,2,a,1"],
    explanation: [
      "객체의 키는 정수처럼 보이는 키가 먼저 오름차순으로 나오고, 나머지 문자열 키는 넣은 순서대로 나옵니다. \"-1\" 은 배열 인덱스가 될 수 없어 일반 문자열 키로 취급됩니다.",
      "Map 은 키의 종류와 상관없이 넣은 순서를 그대로 지킵니다. 순서가 중요한 데이터나 숫자 ID 를 키로 쓸 때는 Map 이 안전합니다.",
    ],
    reference: {
      label: "MDN: Map",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map",
    },
  },
  {
    id: "js-weakmap",
    title: "WeakMap 은 언제 쓸까",
    category: "JavaScript 기초",
    kind: "choice",
    question: "WeakMap 에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "문자열과 숫자도 키로 쓸 수 있고, for...of 로 순회할 수 있다",
      "키로 쓴 객체를 다른 곳에서 더 이상 참조하지 않으면, 그 항목은 가비지 컬렉션 대상이 된다",
      "Map 보다 조회가 빨라서 큰 데이터를 캐시할 때 쓴다",
      "size 속성으로 항목 수를 알 수 있다",
    ],
    answer: 1,
    explanation: [
      "WeakMap 은 키를 약하게 참조합니다. 키 객체가 다른 곳에서 쓰이지 않으면 항목째 메모리에서 사라질 수 있어, DOM 요소나 객체에 부가 정보를 붙여 둘 때 메모리 누수를 막아 줍니다.",
      "키는 객체(또는 등록되지 않은 심볼)만 됩니다. 언제 사라질지 모르기 때문에 순회도, size 도 지원하지 않습니다.",
    ],
    reference: {
      label: "MDN: WeakMap",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakMap",
    },
  },
  {
    id: "js-block-tdz",
    title: "블록 스코프와 TDZ: 같은 이름의 let",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `let name = "바깥";

{
  try {
    console.log(name);
  } catch (error) {
    console.log(error.name);
  }
  let name = "안쪽";
  console.log(name);
}

console.log(name);
console.log(typeof notDeclared);`,
    output: ["ReferenceError", "안쪽", "바깥", "undefined"],
    explanation: [
      "블록 안에 let name 이 있으면, 그 블록 전체에서 name 은 안쪽 변수를 가리킵니다. 선언 줄보다 위에서 읽어도 바깥 name 으로 넘어가지 않고, 아직 초기화되지 않은 안쪽 변수(TDZ)를 읽어서 ReferenceError 가 납니다.",
      "블록이 끝나면 안쪽 name 은 사라지고 바깥 name 이 다시 보입니다.",
      "아예 선언하지 않은 변수에 typeof 를 쓰면 오류 없이 \"undefined\" 가 나옵니다. TDZ 에 있는 변수에 typeof 를 쓰면 이와 달리 ReferenceError 가 납니다.",
    ],
    reference: {
      label: "MDN: let - Temporal dead zone",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let#temporal_dead_zone_tdz",
    },
  },
  {
    id: "js-new-operator",
    title: "new 가 하는 일과 생성자의 return",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `function User(name) {
  this.name = name;
  return { name: "가짜" };
}

function Admin(name) {
  this.name = name;
  return 42;
}

console.log(new User("철수").name);
console.log(new Admin("영희").name);

function Point() {
  this.x = 1;
}
const p = new Point();
Point.prototype = { y: 2 };

console.log(p instanceof Point);
console.log(new Point() instanceof Point);`,
    output: ["가짜", "영희", "false", "true"],
    explanation: [
      "new 는 빈 객체를 만들고, 그 프로토타입을 생성자의 prototype 으로 연결하고, this 를 그 객체로 정해 함수를 실행한 뒤, 그 객체를 돌려줍니다.",
      "생성자가 객체를 return 하면 new 가 만든 객체 대신 그 객체가 결과가 됩니다. 숫자 같은 원시값을 return 하면 무시됩니다.",
      "instanceof 는 객체의 프로토타입 체인에 생성자의 현재 prototype 이 있는지 봅니다. p 는 예전 prototype 에 연결돼 있어서, prototype 을 바꾼 뒤에는 false 가 됩니다.",
    ],
    reference: {
      label: "MDN: new",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/new",
    },
  },
  {
    id: "js-class-super",
    title: "클래스 상속: 필드 초기화와 super",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `class Parent {
  name = "부모";
  constructor() {
    console.log("Parent: " + this.name);
  }
  hello() {
    return "부모 hello";
  }
}

class Child extends Parent {
  name = "자식";
  constructor() {
    super();
    console.log("Child: " + this.name);
  }
  hello() {
    return super.hello() + " → 자식 hello";
  }
}

console.log(new Child().hello());`,
    output: ["Parent: 부모", "Child: 자식", "부모 hello → 자식 hello"],
    explanation: [
      "자식 클래스의 필드는 super() 가 끝난 직후에 초기화됩니다. 그래서 부모 생성자가 실행되는 동안 this.name 은 아직 부모의 필드 값입니다.",
      "super() 를 부르기 전에는 this 를 쓸 수 없습니다. 자식 생성자에서 this 를 먼저 쓰면 ReferenceError 가 납니다.",
      "메서드 안의 super.hello() 는 부모 프로토타입의 메서드를 현재 this 로 호출합니다. 덮어쓴 메서드에서 부모 동작을 이어 쓸 때 씁니다.",
    ],
    reference: {
      label: "MDN: super",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/super",
    },
  },
  {
    id: "js-json-stringify",
    title: "JSON.stringify 가 버리는 값",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(JSON.stringify({ a: undefined, b: () => 1, c: null, d: NaN }));
console.log(JSON.stringify([undefined, () => 1, NaN]));
console.log(JSON.stringify({ date: new Date(0) }));

const copy = JSON.parse(JSON.stringify({ date: new Date(0) }));
console.log(typeof copy.date);`,
    output: ['{"c":null,"d":null}', "[null,null,null]", '{"date":"1970-01-01T00:00:00.000Z"}', "string"],
    explanation: [
      "객체 속성 값이 undefined 나 함수이면 그 속성은 통째로 빠집니다. 배열 안에서는 자리를 지키기 위해 null 로 바뀝니다.",
      "NaN 과 Infinity 는 JSON 에 없는 값이라 null 이 됩니다.",
      "Date 는 toJSON 으로 ISO 문자열이 됩니다. 다시 parse 하면 Date 가 아니라 문자열입니다. 그래서 JSON 으로 하는 깊은 복사는 Date, Map, undefined 등을 잃습니다. 이럴 때는 structuredClone 을 씁니다.",
    ],
    reference: {
      label: "MDN: JSON.stringify",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify",
    },
  },
  {
    id: "js-array-holes",
    title: "비어 있는 배열 칸",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const list = [1, , 3];
console.log(list.length);

let count = 0;
list.forEach(() => count++);
console.log(count);

console.log(list.map((x) => x * 2).join("-"));
console.log(1 in list);

console.log(Array(3).map(() => 0)[0]);
console.log(Array.from({ length: 3 }, () => 0).join(","));`,
    output: ["3", "2", "2--6", "false", "undefined", "0,0,0"],
    explanation: [
      "[1, , 3] 처럼 쉼표 사이를 비우면 길이는 3 이지만 인덱스 1 에는 아예 속성이 없습니다. 그래서 1 in list 는 false 입니다.",
      "forEach, map, filter 같은 메서드는 빈 칸을 건너뜁니다. map 은 결과에도 빈 칸을 그대로 남기고, join 은 빈 칸을 빈 문자열로 이어 붙입니다.",
      "Array(3) 도 빈 칸 3개짜리라 map 콜백이 한 번도 실행되지 않습니다. 값을 채운 배열이 필요하면 Array.from({ length: 3 }, fn) 이나 Array(3).fill(0) 을 씁니다.",
    ],
    reference: {
      label: "MDN: Array - Array methods and empty slots",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array#array_methods_and_empty_slots",
    },
  },
  {
    id: "js-string-immutable",
    title: "문자열은 바꿀 수 없다",
    category: "JavaScript 기초",
    kind: "output",
    question: "strict 모드가 아닌 일반 스크립트입니다. " + Q,
    code: `const word = "hello";
word[0] = "H";
console.log(word);

const upper = word.toUpperCase();
console.log(word + " " + upper);

let greeting = word;
greeting += "!";
console.log(word + " " + greeting);`,
    output: ["hello", "hello HELLO", "hello hello!"],
    explanation: [
      "문자열은 원시값이라 한 글자만 바꿀 수 없습니다. word[0] 에 대입하면 일반 모드에서는 조용히 무시되고, strict 모드에서는 TypeError 가 납니다.",
      "toUpperCase, replace, slice 같은 문자열 메서드는 원본을 두고 새 문자열을 돌려줍니다.",
      "greeting += \"!\" 도 원본을 고치는 것이 아니라 새 문자열을 만들어 greeting 에 다시 넣습니다. word 는 그대로입니다.",
    ],
    reference: {
      label: "MDN: String",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String",
    },
  },
  {
    id: "js-object-to-primitive",
    title: "배열과 객체가 원시값으로 바뀔 때",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(JSON.stringify([] + []));
console.log([] + {});
console.log([1, 2] + [3]);
console.log([] == false);
console.log([0] == false);
console.log(!![]);`,
    output: ['""', "[object Object]", "1,23", "true", "true", "true"],
    explanation: [
      "+ 나 == 에 객체가 오면 먼저 원시값으로 바꿉니다. 배열은 toString 으로 요소를 쉼표로 이은 문자열이 되고, 일반 객체는 \"[object Object]\" 가 됩니다.",
      "그래서 [] + [] 는 빈 문자열, [1, 2] + [3] 은 \"1,2\" 와 \"3\" 을 이은 \"1,23\" 입니다.",
      "[] == false 는 [] 가 \"\" 로, 다시 0 으로 바뀌고 false 도 0 이 되어 true 입니다. 그런데 !![] 는 true 입니다. 객체는 불리언으로 바꿀 때 언제나 true 이기 때문입니다. 이런 혼란 때문에 === 를 씁니다.",
    ],
    reference: {
      label: "MDN: Type coercion - Primitive coercion",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures#primitive_coercion",
    },
  },
  {
    id: "js-number-parse",
    title: "Number, parseInt, parseFloat",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `console.log(Number(""));
console.log(Number("12px"));
console.log(parseInt("12px"));
console.log(parseFloat("3.14.15"));
console.log(Number(null));
console.log(Number(undefined));
console.log(parseInt(0.0000005));`,
    output: ["0", "NaN", "12", "3.14", "0", "NaN", "5"],
    explanation: [
      "Number 는 문자열 전체가 숫자여야 합니다. 하나라도 숫자가 아닌 글자가 있으면 NaN 이고, 빈 문자열은 0 입니다. null 은 0, undefined 는 NaN 입니다.",
      "parseInt 와 parseFloat 는 앞에서부터 읽을 수 있는 데까지만 숫자로 읽습니다. 그래서 \"12px\" 는 12, \"3.14.15\" 는 3.14 입니다.",
      "parseInt 는 인자를 먼저 문자열로 바꿉니다. 0.0000005 는 문자열로 \"5e-7\" 이 되어 5 가 나옵니다. 숫자를 정수로 자를 때는 Math.trunc 를 씁니다.",
    ],
    reference: {
      label: "MDN: parseInt",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/parseInt",
    },
  },
  {
    id: "js-set-dedupe",
    title: "Set 으로 중복 제거하기",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const a = { id: 1 };
const users = new Set([a, a, { id: 1 }, { id: 1 }]);
console.log(users.size);

const ids = new Set([1, "1", 1, NaN, NaN]);
console.log(ids.size);

console.log([...new Set("banana")].join(""));

const list = [{ id: 1, v: "a" }, { id: 1, v: "b" }];
const unique = [...new Map(list.map((u) => [u.id, u])).values()];
console.log(unique.length + " " + unique[0].v);`,
    output: ["3", "3", "ban", "1 b"],
    explanation: [
      "Set 은 객체를 참조로 비교합니다. 같은 변수 a 는 한 번만 들어가지만, 내용이 같은 객체 리터럴 두 개는 서로 다른 객체라 둘 다 들어갑니다.",
      "원시값은 === 와 비슷하게 비교해서 1 과 \"1\" 은 다릅니다. 다만 NaN 은 NaN 끼리 같다고 봐서 하나만 남습니다.",
      "객체 배열을 id 기준으로 중복 제거하려면 id 를 키로 하는 Map 을 씁니다. 같은 키를 다시 넣으면 값은 덮어쓰고 순서는 처음 자리를 지켜서, 마지막 값 \"b\" 가 남습니다.",
    ],
    reference: {
      label: "MDN: Set - Value equality",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set#value_equality",
    },
  },
  {
    id: "js-define-property",
    title: "Object.defineProperty 의 기본값",
    category: "JavaScript 기초",
    kind: "output",
    question: "strict 모드가 아닌 일반 스크립트입니다. " + Q,
    code: `const user = { name: "철수" };
Object.defineProperty(user, "id", { value: 7 });

user.id = 99;
console.log(user.id);
console.log(Object.keys(user).join(","));
console.log(JSON.stringify(user));

delete user.id;
console.log(user.id);`,
    output: ["7", "name", '{"name":"철수"}', "7"],
    explanation: [
      "defineProperty 로 만든 속성은 writable, enumerable, configurable 이 따로 지정하지 않으면 모두 false 입니다.",
      "writable 이 false 라 값을 바꿀 수 없고, enumerable 이 false 라 Object.keys, for...in, JSON.stringify 에 나오지 않습니다. configurable 이 false 라 delete 도 되지 않습니다.",
      "일반 모드에서는 이런 실패가 조용히 무시되고, strict 모드에서는 TypeError 가 납니다. 평소처럼 점으로 만든 속성은 세 값이 모두 true 입니다.",
    ],
    reference: {
      label: "MDN: Object.defineProperty",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty",
    },
  },
  {
    id: "js-currying",
    title: "커링: 인자를 하나씩 받는 함수",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `const add = (a) => (b) => (c) => a + b + c;
const addTen = add(10);
console.log(addTen(1)(2));
console.log(typeof add(1)(2));

function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn(...args);
    return (...more) => curried(...args, ...more);
  };
}

const volume = curry((w, h, d) => w * h * d);
console.log(volume(2)(3)(4));
console.log(volume(2, 3)(4));
console.log(((a, b = 1, c) => 0).length);`,
    output: ["13", "function", "24", "24", "1"],
    explanation: [
      "커링은 인자 여러 개를 받는 함수를, 인자를 하나씩 받아 다음 함수를 돌려주는 함수로 바꾸는 것입니다. add(1)(2) 는 아직 c 를 기다리는 함수입니다.",
      "addTen 처럼 앞쪽 인자를 미리 채워 둔 함수를 만들어 재사용할 수 있습니다. 각 단계의 함수는 클로저로 앞에서 받은 값을 기억합니다.",
      "curry 는 fn.length 로 필요한 인자 수를 알아냅니다. length 는 기본값이 있는 매개변수 앞까지만 세서, (a, b = 1, c) 의 length 는 1 입니다.",
    ],
    reference: {
      label: "MDN: Function.length",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/length",
    },
  },
  {
    id: "js-strict-this-nested",
    title: "strict 모드에서 안쪽 함수의 this",
    category: "JavaScript 기초",
    kind: "output",
    question: Q,
    code: `"use strict";

function whoAmI() {
  return this;
}

const obj = {
  name: "obj",
  regular() {
    function nested() {
      return this;
    }
    return nested();
  },
  arrow() {
    const nested = () => this.name;
    return nested();
  },
};

console.log(whoAmI());
console.log(obj.regular());
console.log(obj.arrow());
console.log(whoAmI.call(5));`,
    output: ["undefined", "undefined", "obj", "5"],
    explanation: [
      "일반 함수의 this 는 어떻게 호출했느냐로 정해집니다. 앞에 객체 없이 그냥 호출하면 strict 모드에서는 undefined, 일반 모드에서는 전역 객체입니다.",
      "메서드 안에서 선언한 안쪽 함수도 그냥 호출하면 마찬가지입니다. 바깥 메서드의 this 를 물려받지 않습니다.",
      "화살표 함수는 자기 this 가 없어서 감싸는 함수의 this 를 그대로 씁니다. strict 모드에서는 call 로 넘긴 원시값 5 도 객체로 감싸지 않고 그대로 this 가 됩니다.",
    ],
    reference: {
      label: "MDN: this",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this",
    },
  },
];
