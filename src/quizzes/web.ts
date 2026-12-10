import type { Quiz } from "./types";

export const web: Quiz[] = [
  {
    id: "web-event-propagation",
    title: "이벤트 캡처링과 버블링",
    category: "브라우저와 웹",
    kind: "choice",
    question: "outer 안에 있는 button 을 한 번 눌렀습니다. 콘솔에 찍히는 순서는 무엇일까요?",
    code: `// <div id="outer"><button id="button">클릭</button></div>

outer.addEventListener("click", () => console.log("outer 캡처"), true);
outer.addEventListener("click", () => console.log("outer 버블"));
button.addEventListener("click", () => console.log("button"));`,
    choices: [
      "button → outer 캡처 → outer 버블",
      "outer 캡처 → outer 버블 → button",
      "button → outer 버블 → outer 캡처",
      "outer 캡처 → button → outer 버블",
    ],
    answer: 3,
    explanation: [
      "이벤트는 문서 맨 위에서 대상까지 내려가는 캡처 단계를 거친 뒤, 대상에서 다시 위로 올라가는 버블 단계를 거칩니다.",
      "addEventListener 의 셋째 인자가 true 이면 캡처 단계에서, 없으면 버블 단계에서 실행됩니다.",
      "버블링 덕분에 부모 하나에만 리스너를 달고 event.target 으로 어떤 자식이 눌렸는지 구분할 수 있습니다. 이것이 이벤트 위임입니다.",
    ],
    reference: {
      label: "MDN: Event bubbling",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling",
    },
  },
  {
    id: "web-script-defer-async",
    title: "script 의 defer 와 async",
    category: "브라우저와 웹",
    kind: "choice",
    question: "head 안에 넣은 <script defer src=\"app.js\"> 에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "HTML 파싱과 나란히 내려받고, 파싱이 끝난 뒤 문서에 적힌 순서대로 실행한다",
      "내려받는 동안 HTML 파싱을 멈춘다",
      "내려받기가 끝나는 즉시 실행하므로 여러 개일 때 실행 순서가 보장되지 않는다",
      "DOMContentLoaded 이벤트가 끝난 뒤에 실행한다",
    ],
    answer: 0,
    explanation: [
      "속성이 없는 script 는 내려받고 실행하는 동안 HTML 파싱을 멈춥니다.",
      "defer 는 파싱을 막지 않고 내려받은 뒤, 파싱이 끝나면 문서 순서대로 실행합니다. 실행은 DOMContentLoaded 직전입니다.",
      "async 도 파싱을 막지 않고 내려받지만, 다 받는 즉시 실행해서 순서가 보장되지 않습니다. 다른 코드에 의존하지 않는 분석 스크립트 등에 씁니다.",
    ],
    reference: {
      label: "MDN: <script> defer",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script#defer",
    },
  },
  {
    id: "web-layout-vs-composite",
    title: "레이아웃을 다시 계산하게 만드는 속성",
    category: "브라우저와 웹",
    kind: "choice",
    question:
      "요소를 움직이는 애니메이션을 만들려고 합니다. 다음 중 레이아웃을 다시 계산하지 않고 처리할 수 있는 방법은 무엇일까요?",
    choices: [
      "position: absolute 요소의 left 값을 바꾼다",
      "margin-left 값을 바꾼다",
      "transform: translateX() 값을 바꾼다",
      "width 값을 바꾼다",
    ],
    answer: 2,
    explanation: [
      "브라우저는 스타일 계산, 레이아웃(위치와 크기), 페인트(픽셀 그리기), 합성 순서로 화면을 만듭니다.",
      "left, margin, width 는 요소의 위치나 크기를 바꾸므로 레이아웃부터 다시 합니다.",
      "transform 과 opacity 는 이미 그려 둔 레이어를 합성 단계에서 옮기거나 투명도만 바꾸면 되므로 레이아웃과 페인트를 건너뛸 수 있습니다. 애니메이션에 이 둘을 쓰라는 이유입니다.",
    ],
    reference: {
      label: "MDN: CSS and JavaScript animation performance",
      url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/CSS_JavaScript_animation_performance",
    },
  },
  {
    id: "web-main-thread-blocking",
    title: "긴 동기 작업과 화면 갱신",
    category: "브라우저와 웹",
    kind: "choice",
    question: "버튼을 누르면 화면은 어떻게 보일까요?",
    code: `button.addEventListener("click", () => {
  status.textContent = "처리 중...";

  // 3초 동안 걸리는 동기 계산
  const start = Date.now();
  while (Date.now() - start < 3000) {}

  status.textContent = "완료";
});`,
    choices: [
      '곧바로 "처리 중..." 이 보이고 3초 뒤 "완료" 로 바뀐다',
      '3초 동안 아무 변화가 없다가 "완료" 만 보인다',
      '"처리 중..." 과 "완료" 가 3초 동안 번갈아 깜빡인다',
      '"처리 중..." 이 보인 채로 멈추고 "완료" 는 보이지 않는다',
    ],
    answer: 1,
    explanation: [
      "자바스크립트 실행과 화면 그리기는 같은 메인 스레드에서 번갈아 일어납니다. 핸들러가 끝나기 전에는 브라우저가 화면을 그릴 기회가 없습니다.",
      "textContent 를 바꾼 것은 DOM 에 기록될 뿐이고, 화면에는 핸들러가 끝난 뒤의 최종 상태만 그려집니다. 그동안 클릭과 스크롤도 반응하지 않습니다.",
      "긴 작업은 잘게 나눠 중간에 제어를 돌려주거나 Web Worker 로 옮깁니다. 이런 지연을 재는 지표가 INP 입니다.",
    ],
    reference: {
      label: "web.dev: Optimize long tasks",
      url: "https://web.dev/articles/optimize-long-tasks",
    },
  },
  {
    id: "web-debounce-vs-throttle",
    title: "디바운스와 쓰로틀의 실행 횟수",
    category: "브라우저와 웹",
    kind: "choice",
    question:
      "이벤트가 0ms 부터 900ms 까지 100ms 간격으로 10번 발생했습니다. 300ms 디바운스(마지막 이벤트 뒤에 실행)와 300ms 쓰로틀(첫 이벤트에 곧바로 실행하고, 그 뒤 300ms 동안의 이벤트는 무시)을 각각 걸면 핸들러는 몇 번 실행될까요?",
    choices: [
      "디바운스 1번, 쓰로틀 4번",
      "디바운스 4번, 쓰로틀 1번",
      "디바운스 1번, 쓰로틀 10번",
      "디바운스 3번, 쓰로틀 3번",
    ],
    answer: 0,
    explanation: [
      "디바운스는 이벤트가 올 때마다 타이머를 다시 맞춥니다. 이벤트 간격이 100ms 로 300ms 보다 짧아서 계속 미뤄지다가, 마지막 이벤트 300ms 뒤인 1200ms 에 한 번만 실행됩니다.",
      "쓰로틀은 0ms 에 실행하고 300ms 동안 무시하므로 0, 300, 600, 900ms 에 네 번 실행됩니다.",
      "검색어 자동완성처럼 입력이 끝난 뒤의 값만 필요하면 디바운스를, 스크롤 위치처럼 진행 중에도 일정 간격으로 값이 필요하면 쓰로틀을 씁니다.",
    ],
    reference: {
      label: "MDN: Debounce",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/Debounce",
    },
  },
  {
    id: "web-cors",
    title: "CORS 오류는 누가 막는 걸까",
    category: "브라우저와 웹",
    kind: "choice",
    question:
      "https://app.example.com 페이지에서 fetch 로 https://api.other.com 의 GET API 를 호출했더니 콘솔에 CORS 오류가 났습니다. 맞는 설명은 무엇일까요?",
    choices: [
      "서버가 요청을 거부한 것이므로 curl 로 같은 주소를 호출해도 같은 오류가 난다",
      "fetch 에 Access-Control-Allow-Origin 헤더를 넣어 보내면 해결된다",
      "응답에 이 출처를 허용한다는 헤더가 없어서 브라우저가 응답을 자바스크립트에 넘겨주지 않은 것이다",
      "두 주소의 프로토콜이 모두 https 라서 같은 출처로 취급된다",
    ],
    answer: 2,
    explanation: [
      "출처는 프로토콜, 호스트, 포트의 조합입니다. 호스트가 다르면 다른 출처입니다.",
      "CORS 는 브라우저가 적용하는 규칙입니다. 서버가 응답 헤더 Access-Control-Allow-Origin 으로 허용하지 않으면 브라우저가 응답을 스크립트에 넘기지 않습니다. curl 이나 서버끼리의 호출에는 적용되지 않습니다.",
      "허용 헤더는 요청이 아니라 서버의 응답에 있어야 합니다. API 서버 설정을 바꾸거나, 같은 출처의 서버를 거쳐 호출하도록 프록시를 둡니다.",
    ],
    reference: {
      label: "MDN: Cross-Origin Resource Sharing (CORS)",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS",
    },
  },
  {
    id: "web-cache-control",
    title: "Cache-Control: no-cache 의 뜻",
    category: "브라우저와 웹",
    kind: "choice",
    question: "응답 헤더 Cache-Control: no-cache 의 뜻으로 맞는 것은 무엇일까요?",
    choices: [
      "브라우저는 이 응답을 저장하면 안 된다",
      "저장은 할 수 있지만, 쓰기 전에 매번 서버에 바뀌었는지 확인해야 한다",
      "한 번 받으면 다시는 서버에 요청하지 않는다",
      "CDN 같은 공유 캐시에만 저장할 수 있다",
    ],
    answer: 1,
    explanation: [
      "이름과 달리 no-cache 는 캐시 금지가 아닙니다. 저장해 두되 쓸 때마다 서버에 재검증하라는 뜻입니다. 바뀌지 않았으면 서버는 본문 없이 304 로 답합니다.",
      "아예 저장하지 말라는 것은 no-store 입니다.",
      "보통 HTML 은 no-cache 로 항상 최신인지 확인하게 하고, 파일 이름에 해시가 붙은 JS·CSS 는 max-age 를 길게 주고 immutable 로 둡니다.",
    ],
    reference: {
      label: "MDN: Cache-Control",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control",
    },
  },
  {
    id: "web-storage-cookie",
    title: "쿠키와 localStorage",
    category: "브라우저와 웹",
    kind: "choice",
    question: "브라우저 저장소에 대한 설명으로 틀린 것은 무엇일까요?",
    choices: [
      "HttpOnly 쿠키는 자바스크립트의 document.cookie 로 읽을 수 없다",
      "localStorage 의 값은 탭을 닫았다 열어도 남아 있다",
      "쿠키는 조건이 맞는 요청에 브라우저가 자동으로 실어 보낸다",
      "localStorage 의 값은 같은 출처로 가는 요청마다 자동으로 서버에 전송된다",
    ],
    answer: 3,
    explanation: [
      "localStorage 는 브라우저 안에만 있고 요청에 자동으로 실리지 않습니다. 서버에 보내려면 코드에서 직접 헤더나 본문에 넣어야 합니다.",
      "쿠키는 자동으로 전송되므로 로그인 유지에 편하지만, 그 때문에 다른 사이트가 요청을 유도하는 CSRF 를 SameSite 설정 등으로 막아야 합니다.",
      "HttpOnly 쿠키는 스크립트가 읽지 못해서, XSS 로 스크립트가 심겨도 토큰을 빼 가기 어렵습니다. localStorage 에 둔 토큰은 스크립트가 그대로 읽을 수 있습니다.",
    ],
    reference: {
      label: "MDN: Using HTTP cookies",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies",
    },
  },
  {
    id: "web-hydration",
    title: "SSR 과 hydration",
    category: "브라우저와 웹",
    kind: "choice",
    question: "서버에서 렌더링한 React 페이지의 hydration 에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "서버가 보낸 HTML 을 지우고 브라우저에서 DOM 을 처음부터 다시 만든다",
      "서버가 보낸 HTML 의 DOM 을 그대로 두고, 컴포넌트를 실행해 이벤트 핸들러와 state 를 연결한다",
      "hydration 이 끝나기 전에는 화면에 아무것도 보이지 않는다",
      "서버와 브라우저의 렌더링 결과가 달라도 아무 문제가 없다",
    ],
    answer: 1,
    explanation: [
      "서버 렌더링은 HTML 을 먼저 보내 내용을 빨리 보여 줍니다. 이때는 버튼이 보여도 눌러서 동작하지는 않습니다.",
      "hydration 은 브라우저에서 같은 컴포넌트를 실행해, 이미 있는 DOM 에 이벤트 핸들러와 state 를 붙이는 과정입니다. DOM 을 새로 만들지 않습니다.",
      "그래서 서버와 브라우저의 첫 렌더링 결과가 같아야 합니다. 렌더링 중에 Date.now() 나 window 값을 쓰면 결과가 달라져 hydration 불일치 오류가 납니다.",
    ],
    reference: {
      label: "React: hydrateRoot",
      url: "https://react.dev/reference/react-dom/client/hydrateRoot",
    },
  },
  {
    id: "web-vitals-cls",
    title: "Core Web Vitals: 무엇을 재는 지표일까",
    category: "브라우저와 웹",
    kind: "choice",
    question:
      "기사 본문 위의 이미지에 width 와 height 를 지정하지 않았습니다. 이미지가 늦게 뜨면서 읽고 있던 본문이 아래로 밀립니다. 이 문제를 직접 나타내는 지표는 무엇일까요?",
    choices: [
      "LCP (Largest Contentful Paint)",
      "INP (Interaction to Next Paint)",
      "TTFB (Time to First Byte)",
      "CLS (Cumulative Layout Shift)",
    ],
    answer: 3,
    explanation: [
      "CLS 는 사용자가 예상하지 못한 레이아웃 이동이 얼마나 일어났는지를 잽니다. 이미지에 width 와 height 를 주거나 aspect-ratio 로 자리를 미리 잡아 두면 줄어듭니다.",
      "LCP 는 가장 큰 콘텐츠가 그려질 때까지의 시간, INP 는 클릭이나 입력 뒤 화면이 반응할 때까지의 시간입니다.",
      "TTFB 는 서버의 첫 응답이 도착할 때까지의 시간으로, Core Web Vitals 세 가지에는 들지 않습니다.",
    ],
    reference: { label: "web.dev: Web Vitals", url: "https://web.dev/articles/vitals" },
  },
  {
    id: "web-css-specificity",
    title: "CSS 선택자 우선순위",
    category: "브라우저와 웹",
    kind: "choice",
    question: "아래 버튼의 글자색은 무엇일까요?",
    code: `<!-- <div id="nav"><button class="btn primary">저장</button></div> -->

#nav button { color: red; }
.btn.primary { color: blue; }
button.btn.primary { color: green; }
.primary { color: orange; }`,
    choices: ["red", "blue", "green", "orange"],
    answer: 0,
    explanation: [
      "우선순위는 (id 개수, class·속성·가상 클래스 개수, 태그 개수) 를 앞자리부터 비교합니다. #nav button 은 (1, 0, 1), button.btn.primary 는 (0, 2, 1) 입니다.",
      "id 가 하나라도 있으면 class 를 몇 개 붙여도 이길 수 없습니다. 그래서 red 입니다. 순서는 우선순위가 같을 때만 따집니다.",
      "id 선택자와 !important 는 덮어쓰기 어려워서 스타일 충돌의 원인이 됩니다. 보통 class 하나 수준으로 맞춰 씁니다.",
    ],
    reference: {
      label: "MDN: Specificity",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity",
    },
  },
  {
    id: "web-stacking-context",
    title: "z-index: 9999 인데 왜 아래에 깔릴까",
    category: "브라우저와 웹",
    kind: "choice",
    question: "모달의 z-index 가 9999 인데 header 아래에 깔립니다. 이유는 무엇일까요?",
    code: `<main style="position: relative; z-index: 1">
  <div class="modal" style="position: fixed; z-index: 9999">모달</div>
</main>
<header style="position: relative; z-index: 2">헤더</header>`,
    choices: [
      "position: fixed 요소에는 z-index 가 적용되지 않는다",
      "z-index 의 최대값은 999 이다",
      "main 이 z-index: 1 로 쌓임 맥락을 만들어서, 모달은 main 안에서만 위로 올라가고 main 전체는 header 보다 아래에 있다",
      "header 가 HTML 에서 뒤에 나오기 때문에 항상 위에 그려진다",
    ],
    answer: 2,
    explanation: [
      "position 과 z-index 를 함께 준 요소, opacity 가 1 보다 작은 요소, transform 이 있는 요소 등은 새 쌓임 맥락(stacking context)을 만듭니다.",
      "쌓임 맥락 안의 z-index 는 그 안에서만 비교됩니다. 바깥에서는 main 이 하나의 덩어리로 z-index 1 이라서 2 인 header 보다 아래입니다.",
      "모달을 body 바로 아래에 렌더링하는 것이 해결책입니다. React 에서는 createPortal 을 씁니다.",
    ],
    reference: {
      label: "MDN: Stacking context",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_positioned_layout/Stacking_context",
    },
  },
  {
    id: "web-401-vs-403",
    title: "HTTP 401 과 403",
    category: "브라우저와 웹",
    kind: "choice",
    question: "로그인한 일반 사용자가 관리자 전용 API 를 호출했습니다. 가장 알맞은 응답 상태 코드는 무엇일까요?",
    choices: ["400 Bad Request", "401 Unauthorized", "403 Forbidden", "404 Not Found"],
    answer: 2,
    explanation: [
      "401 은 누구인지 확인되지 않았다는 뜻입니다. 토큰이 없거나 만료된 경우로, 클라이언트는 다시 로그인하거나 토큰을 갱신합니다.",
      "403 은 누구인지는 알지만 권한이 없다는 뜻입니다. 다시 로그인해도 결과가 같으므로 권한 없음 화면을 보여 줍니다.",
      "리소스가 있다는 사실조차 숨기고 싶을 때 일부러 404 를 돌려주기도 합니다.",
    ],
    reference: {
      label: "MDN: HTTP response status codes",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status",
    },
  },
  {
    id: "web-etag-304",
    title: "ETag 와 304 Not Modified",
    category: "브라우저와 웹",
    kind: "choice",
    question:
      '브라우저가 캐시해 둔 응답에 ETag: "abc" 가 있었습니다. 캐시가 만료된 뒤 같은 주소를 다시 요청할 때 일어나는 일로 맞는 것은 무엇일까요?',
    choices: [
      "캐시를 버리고 아무 헤더 없이 처음부터 다시 받는다",
      'If-None-Match: "abc" 를 보내고, 서버의 리소스가 그대로면 본문 없이 304 를 받아 캐시를 다시 쓴다',
      "서버에 묻지 않고 만료된 캐시를 계속 쓴다",
      "서버가 304 를 보내면 본문이 비어 있으므로 화면이 빈다",
    ],
    answer: 1,
    explanation: [
      "ETag 는 리소스 버전을 나타내는 식별자입니다. 캐시가 만료되면 브라우저는 가진 ETag 를 If-None-Match 헤더에 담아 바뀌었는지 묻습니다. 이를 재검증이라고 합니다.",
      "바뀌지 않았으면 서버는 본문 없이 304 를 보내고, 브라우저는 캐시된 본문을 그대로 씁니다. 왕복은 생기지만 전송량이 크게 줄어듭니다.",
      "Last-Modified 와 If-Modified-Since 도 같은 역할을 날짜로 합니다.",
    ],
    reference: {
      label: "MDN: HTTP caching",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
    },
  },
  {
    id: "web-button-vs-div",
    title: "div 에 onClick 을 달면 생기는 문제",
    category: "브라우저와 웹",
    kind: "choice",
    question: "<div onClick={save}>저장</div> 대신 <button onClick={save}>저장</button> 을 써야 하는 가장 큰 이유는 무엇일까요?",
    choices: [
      "div 에서는 click 이벤트가 발생하지 않는다",
      "button 이 렌더링 성능이 더 좋다",
      "button 은 기본 스타일이 있어서 꾸미기 편하다",
      "button 은 Tab 으로 포커스되고 Enter, Space 로 누를 수 있으며, 스크린 리더에 버튼이라고 읽힌다",
    ],
    answer: 3,
    explanation: [
      "div 는 의미가 없는 상자라서 키보드로 포커스할 수 없고, 스크린 리더도 누를 수 있는 요소인지 알려 주지 않습니다. 마우스를 쓰지 않는 사용자는 저장을 할 수 없습니다.",
      "div 로 같은 동작을 만들려면 role=\"button\", tabIndex={0}, 키보드 이벤트 처리를 모두 직접 붙여야 합니다. 처음부터 button 을 쓰는 편이 간단합니다.",
      "form 안의 button 은 type 기본값이 submit 이라 폼을 제출합니다. 제출용이 아니면 type=\"button\" 을 씁니다.",
    ],
    reference: {
      label: "MDN: The Button element",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
    },
  },
  {
    id: "web-idempotent-methods",
    title: "멱등한 HTTP 메서드",
    category: "브라우저와 웹",
    kind: "choice",
    question: "같은 요청을 여러 번 보내도 서버 상태가 한 번 보낸 것과 같은 것을 멱등하다고 합니다. 멱등하지 않은 메서드는 무엇일까요?",
    choices: ["GET", "PUT", "DELETE", "POST"],
    answer: 3,
    explanation: [
      "GET 은 조회만 하고, PUT 은 리소스를 통째로 같은 값으로 바꾸고, DELETE 는 이미 지워졌다면 더 지울 것이 없으므로 여러 번 보내도 결과 상태가 같습니다.",
      "POST 는 보낼 때마다 새 주문이나 새 글을 만들 수 있어 멱등하지 않습니다. 결제 버튼을 두 번 눌러 두 번 결제되는 문제가 여기서 생깁니다.",
      "그래서 POST 는 실패해도 함부로 자동 재시도하지 않고, 버튼을 요청 중에 비활성화하거나 Idempotency-Key 헤더로 중복을 막습니다. PATCH 는 구현에 따라 멱등하지 않을 수 있습니다.",
    ],
    reference: {
      label: "MDN: Idempotent",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/Idempotent",
    },
  },
  {
    id: "web-rendering-pipeline",
    title: "브라우저 렌더링 과정의 순서",
    category: "브라우저와 웹",
    kind: "choice",
    question: "브라우저가 HTML 과 CSS 를 받아 화면에 그리는 과정을 순서대로 나열한 것은 무엇일까요?",
    choices: [
      "DOM·CSSOM 생성 → 렌더 트리 → 레이아웃 → 페인트 → 합성",
      "DOM·CSSOM 생성 → 페인트 → 레이아웃 → 렌더 트리 → 합성",
      "렌더 트리 → DOM·CSSOM 생성 → 합성 → 레이아웃 → 페인트",
      "DOM·CSSOM 생성 → 레이아웃 → 렌더 트리 → 합성 → 페인트",
    ],
    answer: 0,
    explanation: [
      "HTML 을 파싱해 DOM 을, CSS 를 파싱해 CSSOM 을 만들고, 둘을 합쳐 화면에 보일 요소만 담은 렌더 트리를 만듭니다. display: none 인 요소는 렌더 트리에 들어가지 않습니다.",
      "레이아웃(리플로우)에서 각 요소의 위치와 크기를 계산하고, 페인트에서 글자, 색, 그림자 같은 픽셀을 레이어별로 그립니다.",
      "마지막으로 합성 단계에서 레이어들을 순서대로 겹쳐 화면에 내보냅니다. transform 과 opacity 만 바꾸는 애니메이션은 이 단계만 다시 하므로 가볍습니다.",
    ],
    reference: {
      label: "MDN: How browsers work",
      url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work",
    },
  },
  {
    id: "web-forced-reflow",
    title: "반복문 안에서 offsetHeight 를 읽으면",
    category: "브라우저와 웹",
    kind: "choice",
    question: "아래 코드가 느린 가장 큰 이유는 무엇일까요?",
    code: `for (const box of boxes) {
  box.style.width = container.offsetWidth / 2 + "px";
}`,
    choices: [
      "style.width 에 문자열을 넣어서",
      "스타일을 바꾼 뒤 레이아웃 값을 읽을 때마다 브라우저가 레이아웃을 즉시 다시 계산해서",
      "for...of 가 일반 for 문보다 느려서",
      "offsetWidth 는 서버에 물어보는 값이라서",
    ],
    answer: 1,
    explanation: [
      "브라우저는 보통 스타일 변경을 모아 두었다가 다음 프레임에 한 번에 레이아웃을 계산합니다.",
      "그런데 스타일을 바꾼 뒤 offsetWidth, getBoundingClientRect 같은 레이아웃 값을 읽으면, 정확한 값을 주려고 그 자리에서 레이아웃을 다시 계산합니다(강제 동기 레이아웃). 반복문 안에서 쓰기와 읽기를 섞으면 이 일이 요소 수만큼 반복됩니다(레이아웃 스래싱).",
      "읽기를 반복문 밖에서 한 번만 하고, 쓰기는 그다음에 몰아서 합니다.",
    ],
    reference: {
      label: "web.dev: Avoid large, complex layouts and layout thrashing",
      url: "https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing",
    },
  },
  {
    id: "web-http-versions",
    title: "HTTP/1.1, HTTP/2, HTTP/3",
    category: "브라우저와 웹",
    kind: "choice",
    question: "HTTP 버전에 대한 설명으로 틀린 것은 무엇일까요?",
    choices: [
      "HTTP/2 는 연결 하나에서 여러 요청과 응답을 동시에 주고받는 멀티플렉싱을 지원한다",
      "HTTP/2 는 헤더를 압축해서 보낸다",
      "HTTP/3 는 TCP 대신 UDP 기반의 QUIC 위에서 동작한다",
      "HTTP/2 에서도 도메인을 여러 개로 나누고 파일을 하나로 합치는 것이 필수적인 최적화다",
    ],
    answer: 3,
    explanation: [
      "HTTP/1.1 은 연결 하나에서 응답을 순서대로 하나씩 받아서, 앞 응답이 늦으면 뒤가 모두 기다립니다. 그래서 도메인 나누기, 파일 합치기, 이미지 스프라이트 같은 우회책을 썼습니다.",
      "HTTP/2 는 한 연결에서 여러 스트림을 섞어 보내고 헤더를 압축합니다. 연결 하나로 충분해서 예전 우회책은 오히려 캐시 효율을 떨어뜨릴 수 있습니다.",
      "HTTP/2 도 TCP 패킷 하나가 손실되면 모든 스트림이 기다립니다. HTTP/3 는 QUIC 을 써서 이 문제를 줄이고 연결 수립도 빠르게 합니다.",
    ],
    reference: {
      label: "MDN: Evolution of HTTP",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP",
    },
  },
  {
    id: "web-https-tls",
    title: "HTTPS 는 무엇을 지켜 줄까",
    category: "브라우저와 웹",
    kind: "choice",
    question: "HTTPS(TLS) 에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "모든 데이터를 공개키 암호화로만 주고받는다",
      "인증서로 서버가 진짜인지 확인하고, 핸드셰이크로 정한 대칭키로 데이터를 암호화한다",
      "HTTPS 를 쓰면 XSS 공격도 막을 수 있다",
      "접속하는 도메인 이름까지 모두 숨겨진다",
    ],
    answer: 1,
    explanation: [
      "TLS 핸드셰이크에서 서버는 인증 기관이 서명한 인증서를 보내고, 브라우저는 그 서명과 도메인을 확인해 진짜 서버인지 검증합니다.",
      "이 과정에서 양쪽이 같은 세션 키를 정하고, 이후 데이터는 빠른 대칭키 암호로 주고받습니다. 공개키 암호는 느려서 키를 정하는 데만 씁니다.",
      "HTTPS 는 전송 중 엿보기와 변조를 막을 뿐, 페이지에 심긴 악성 스크립트(XSS)는 막지 못합니다. 또한 IP 주소와, 대부분의 경우 도메인 이름(SNI)은 드러납니다.",
    ],
    reference: {
      label: "MDN: Transport Layer Security",
      url: "https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security",
    },
  },
  {
    id: "web-xss-innerhtml",
    title: "사용자 입력을 innerHTML 로 넣으면",
    category: "브라우저와 웹",
    kind: "choice",
    question: "댓글 내용을 아래처럼 화면에 넣고 있습니다. 가장 큰 문제와 해결책은 무엇일까요?",
    code: `comment.innerHTML = userInput;`,
    choices: [
      "느려지므로 appendChild 를 쓴다",
      "입력에 담긴 HTML 과 스크립트가 실행될 수 있으므로(XSS) textContent 를 쓰거나 검증된 라이브러리로 정화한다",
      "CORS 오류가 나므로 서버에 Access-Control-Allow-Origin 을 추가한다",
      "문제없다. 브라우저가 innerHTML 안의 모든 위험한 코드를 막아 준다",
    ],
    answer: 1,
    explanation: [
      "innerHTML 은 문자열을 HTML 로 해석합니다. script 태그는 실행되지 않지만 <img src=x onerror=...> 같은 속성으로 스크립트를 실행할 수 있습니다. 이렇게 남의 페이지에서 스크립트를 실행시키는 공격이 XSS 입니다.",
      "글자로만 보여 줄 때는 textContent 를 씁니다. React 의 JSX 는 값을 자동으로 이스케이프하므로 안전하지만, dangerouslySetInnerHTML 은 같은 위험이 있습니다.",
      "HTML 을 꼭 넣어야 한다면 DOMPurify 같은 라이브러리로 정화하고, Content-Security-Policy 헤더로 인라인 스크립트 실행을 막아 피해를 줄입니다.",
    ],
    reference: {
      label: "MDN: Cross-site scripting (XSS)",
      url: "https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS",
    },
  },
  {
    id: "web-cors-preflight",
    title: "프리플라이트 요청은 언제 갈까",
    category: "브라우저와 웹",
    kind: "choice",
    question: "다른 출처로 보내는 fetch 중에서, 본 요청 전에 OPTIONS 프리플라이트 요청이 먼저 가는 것은 무엇일까요?",
    choices: [
      "헤더를 따로 넣지 않은 GET 요청",
      "Content-Type 이 application/x-www-form-urlencoded 인 POST 요청",
      "Content-Type 이 application/json 인 POST 요청",
      "img 태그로 다른 출처의 이미지를 불러올 때",
    ],
    answer: 2,
    explanation: [
      "GET, HEAD, POST 이면서, 직접 넣은 헤더가 Accept, Content-Type 같은 안전한 목록뿐이고, Content-Type 이 form 이나 text/plain 이면 단순 요청이라 프리플라이트 없이 바로 보냅니다.",
      "application/json 이나 Authorization 같은 헤더, PUT, DELETE 메서드를 쓰면 브라우저가 먼저 OPTIONS 로 허용 여부를 묻습니다. 서버가 Access-Control-Allow-Methods, Allow-Headers 로 허락해야 본 요청이 갑니다.",
      "img, script 처럼 fetch 가 아닌 태그로 불러오는 리소스는 CORS 모드가 아니어서 프리플라이트가 없습니다. Access-Control-Max-Age 로 프리플라이트 결과를 캐시할 수 있습니다.",
    ],
    reference: {
      label: "MDN: CORS - Preflighted requests",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS#preflighted_requests",
    },
  },
  {
    id: "web-url-to-screen",
    title: "주소창에 URL 을 입력하면 생기는 일",
    category: "브라우저와 웹",
    kind: "choice",
    question: "주소창에 https://example.com 을 처음 입력했을 때 일어나는 일을 순서대로 나열한 것은 무엇일까요?",
    choices: [
      "TCP 연결 → DNS 조회 → TLS 핸드셰이크 → HTTP 요청 → 렌더링",
      "DNS 조회 → TCP 연결 → TLS 핸드셰이크 → HTTP 요청 → 응답 HTML 파싱과 렌더링",
      "HTTP 요청 → DNS 조회 → TCP 연결 → TLS 핸드셰이크 → 렌더링",
      "DNS 조회 → HTTP 요청 → TLS 핸드셰이크 → TCP 연결 → 렌더링",
    ],
    answer: 1,
    explanation: [
      "먼저 도메인 이름을 IP 주소로 바꿉니다. 브라우저, OS, 공유기 캐시를 거쳐 없으면 DNS 서버에 묻습니다.",
      "그 IP 로 TCP 연결(3-way handshake)을 맺고, https 이므로 TLS 핸드셰이크로 서버를 확인하고 암호화 키를 정합니다. HTTP/3 는 QUIC 으로 이 두 단계를 합칩니다.",
      "HTTP 요청을 보내 받은 HTML 을 파싱하면서 CSS, JS, 이미지를 추가로 요청하고 렌더링합니다. preconnect, dns-prefetch 힌트로 앞 단계를 미리 해 둘 수 있습니다.",
    ],
    reference: {
      label: "MDN: How browsers work",
      url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work",
    },
  },
  {
    id: "web-csr-ssr-ssg-isr",
    title: "CSR, SSR, SSG, ISR",
    category: "브라우저와 웹",
    kind: "choice",
    question:
      "상품이 수만 개인 쇼핑몰의 상품 상세 페이지입니다. 검색 노출이 중요하고, 가격은 몇 분 늦게 반영돼도 괜찮습니다. 가장 알맞은 렌더링 방식은 무엇일까요?",
    choices: [
      "CSR: 빈 HTML 을 보내고 브라우저에서 데이터를 받아 그린다",
      "SSG: 빌드할 때 모든 페이지를 한 번만 만들고 다시 만들지 않는다",
      "ISR: 미리 만든 페이지를 캐시해 두고, 정해진 시간이 지나면 백그라운드에서 다시 만든다",
      "요청마다 SSR 로 새로 렌더링하고 캐시하지 않는다",
    ],
    answer: 2,
    explanation: [
      "CSR 은 첫 HTML 에 내용이 없어 첫 화면이 늦고 검색 노출에 불리합니다. SSR 은 요청마다 서버에서 HTML 을 만들어 항상 최신이지만 서버 부담과 응답 시간이 늘어납니다.",
      "SSG 는 빌드 때 HTML 을 만들어 가장 빠르지만, 페이지가 수만 개면 빌드가 오래 걸리고 내용을 바꾸려면 다시 빌드해야 합니다.",
      "ISR 은 정적 페이지처럼 캐시해서 빠르게 주되, 일정 시간이 지나거나 요청이 있을 때 백그라운드에서 다시 생성합니다. 조금 늦은 반영을 허용하는 많은 페이지에 알맞습니다.",
    ],
    reference: {
      label: "web.dev: Rendering on the Web",
      url: "https://web.dev/articles/rendering-on-the-web",
    },
  },
  {
    id: "web-tree-shaking",
    title: "트리 셰이킹이 잘 되려면",
    category: "브라우저와 웹",
    kind: "choice",
    question: "번들러의 트리 셰이킹(쓰지 않는 코드 제거)에 대한 설명으로 맞는 것은 무엇일까요?",
    choices: [
      "CommonJS 의 require 로 불러와야 가장 잘 동작한다",
      "ES 모듈의 import/export 는 정적으로 분석할 수 있어서, 쓰지 않는 export 를 번들에서 뺄 수 있다",
      "import 한 모듈은 실행 중에 쓰지 않으면 브라우저가 자동으로 내려받지 않는다",
      "import * as lib 로 불러오면 트리 셰이킹이 언제나 불가능하다",
    ],
    answer: 1,
    explanation: [
      "ES 모듈은 import 와 export 가 파일 최상위에 고정되어 있어, 실행하지 않고도 어떤 export 가 쓰이는지 알 수 있습니다. 그래서 쓰지 않는 export 를 지울 수 있습니다.",
      "require 는 실행 중에 조건에 따라 부를 수 있는 함수라 정적으로 분석하기 어렵습니다.",
      "모듈을 불러오기만 해도 전역을 바꾸는 부수 효과가 있으면 지울 수 없습니다. package.json 의 sideEffects 필드로 부수 효과가 없음을 알려 줍니다. 처음에 필요 없는 코드를 나중에 받으려면 dynamic import() 로 코드 분할을 합니다.",
    ],
    reference: {
      label: "MDN: Tree shaking",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking",
    },
  },
  {
    id: "web-lazy-loading-lcp",
    title: "loading=\"lazy\" 를 어디에 쓸까",
    category: "브라우저와 웹",
    kind: "choice",
    question: "이미지 지연 로딩(<img loading=\"lazy\">) 에 대한 설명으로 틀린 것은 무엇일까요?",
    choices: [
      "화면 밖의 이미지는 스크롤해서 가까워질 때 내려받아 초기 로딩을 줄인다",
      "페이지 맨 위의 큰 대표 이미지에도 붙이면 LCP 가 좋아진다",
      "width 와 height 를 함께 지정해야 이미지가 뜰 때 레이아웃이 밀리지 않는다",
      "자바스크립트 없이 브라우저 기능만으로 동작한다",
    ],
    answer: 1,
    explanation: [
      "loading=\"lazy\" 는 화면 밖의 이미지를 뷰포트 근처에 올 때까지 미뤄, 처음에 받을 데이터를 줄입니다.",
      "첫 화면에 보이는 대표 이미지는 보통 LCP(가장 큰 콘텐츠가 그려지는 시점) 요소입니다. 여기에 lazy 를 붙이면 레이아웃이 끝난 뒤에야 요청이 시작되어 LCP 가 늦어집니다. 대표 이미지는 오히려 fetchpriority=\"high\" 로 먼저 받게 합니다.",
      "지연 로딩 이미지도 크기를 지정하지 않으면 늦게 뜨면서 아래 내용을 밀어 CLS 가 나빠집니다.",
    ],
    reference: {
      label: "web.dev: Browser-level image lazy loading",
      url: "https://web.dev/articles/browser-level-image-lazy-loading",
    },
  },
  {
    id: "web-margin-collapse",
    title: "세로 마진 겹침",
    category: "브라우저와 웹",
    kind: "choice",
    question: "두 문단 사이의 세로 간격은 몇 px 일까요?",
    code: `<p style="margin-bottom: 20px">첫째</p>
<p style="margin-top: 30px">둘째</p>`,
    choices: ["20px", "30px", "50px", "0px"],
    answer: 1,
    explanation: [
      "일반 흐름의 블록 요소가 위아래로 맞닿으면 세로 마진이 더해지지 않고 큰 쪽 하나로 합쳐집니다. 그래서 50px 이 아니라 30px 입니다.",
      "부모와 첫째 자식 사이에 테두리, 패딩, 내용이 없으면 자식의 margin-top 이 부모 밖으로 빠져나가 합쳐지기도 합니다.",
      "flex 나 grid 의 자식, float, absolute 요소는 마진이 겹치지 않습니다. display: flow-root 로 새 블록 서식 맥락(BFC)을 만들면 부모와 자식의 겹침을 막을 수 있습니다. 가로 마진은 겹치지 않습니다.",
    ],
    reference: {
      label: "MDN: Mastering margin collapsing",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Box_model/Margin_collapsing",
    },
  },
  {
    id: "web-rem-vs-em",
    title: "rem 과 em",
    category: "브라우저와 웹",
    kind: "choice",
    question: "html 의 font-size 는 16px 입니다. span 의 글자 크기는 몇 px 일까요?",
    code: `<style>
  .box { font-size: 1.5em; }
</style>

<div class="box">
  <div class="box">
    <span style="font-size: 1rem">글자</span>
  </div>
</div>`,
    choices: ["16px", "24px", "36px", "54px"],
    answer: 0,
    explanation: [
      "em 은 부모 글자 크기를 기준으로 합니다. 바깥 .box 는 16 × 1.5 = 24px, 안쪽 .box 는 24 × 1.5 = 36px 이 되어 중첩될수록 커집니다.",
      "rem 은 중첩과 상관없이 루트(html) 의 글자 크기를 기준으로 합니다. 그래서 span 은 16px 입니다.",
      "글자 크기와 간격을 rem 으로 정하면 사용자가 브라우저 기본 글자 크기를 키울 때 함께 커져 접근성에 좋습니다. 버튼 안쪽 여백처럼 그 요소의 글자 크기에 맞춰야 하는 값에는 em 이 편합니다.",
    ],
    reference: {
      label: "MDN: CSS values and units",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Values_and_units",
    },
  },
];
