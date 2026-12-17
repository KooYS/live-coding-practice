import type { Category, Problem } from "./types";
import { counter } from "./counter";
import { toggle } from "./toggle";
import { todo } from "./todo";
import { searchFilter } from "./search-filter";
import { pagination } from "./pagination";
import { userList } from "./user-list";
import { countdown } from "./countdown";
import { useDebounce } from "./use-debounce";
import { tabs } from "./tabs";
import { modal } from "./modal";
import { starRating } from "./star-rating";
import { tree } from "./tree";
import { dynamicFields } from "./dynamic-fields";
import { dropdown } from "./ui/dropdown";
import { carousel } from "./ui/carousel";
import { accordion } from "./ui/accordion";
import { cardGrid } from "./ui/card-grid";
import { virtualList } from "./ui/virtual-list";
import { showHide } from "./more/show-hide";
import { temperature } from "./more/temperature";
import { cart } from "./more/cart";
import { currency } from "./more/currency";
import { multiStepForm } from "./more/multi-step-form";
import { signupForm } from "./more/signup-form";
import { charLimit } from "./more/char-limit";
import { stopwatch } from "./more/stopwatch";
import { useFetch } from "./more/use-fetch";
import { searchRace } from "./more/search-race";
import { useThrottle } from "./more/use-throttle";
import { bugfixProblems } from "./bugfix";
import { moreBugfixProblems } from "./bugfix/more";
import { jsProblems } from "./js";
import { ui2Problems } from "./ui2";
import { hookProblems } from "./hooks";
import { patternProblems } from "./patterns";

// Within a category, problems are listed from easier to harder.
export const problems: Problem[] = [
  counter,
  toggle,
  showHide,
  searchFilter,
  currency,
  pagination,
  todo,
  userList,
  countdown,
  stopwatch,
  searchRace,
  useDebounce,
  useThrottle,
  useFetch,
  tabs,
  accordion,
  starRating,
  carousel,
  cardGrid,
  modal,
  dropdown,
  virtualList,
  charLimit,
  multiStepForm,
  signupForm,
  dynamicFields,
  temperature,
  tree,
  cart,
  ...ui2Problems,
  ...hookProblems,
  ...patternProblems,
  ...jsProblems,
  ...bugfixProblems,
  ...moreBugfixProblems,
];

export const categories: Category[] = [
  "상태와 리스트",
  "이펙트와 비동기",
  "커스텀 훅",
  "UI 컴포넌트",
  "폼",
  "구조",
  "디자인 패턴",
  "JavaScript 구현",
  "버그 수정",
];

export const getProblem = (id: string) => problems.find((p) => p.id === id);
