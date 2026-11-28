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

export const problems: Problem[] = [
  counter,
  toggle,
  todo,
  searchFilter,
  pagination,
  userList,
  countdown,
  useDebounce,
  tabs,
  modal,
  starRating,
  tree,
  dynamicFields,
];

export const categories: Category[] = [
  "상태와 리스트",
  "이펙트와 비동기",
  "커스텀 훅",
  "UI 컴포넌트",
  "구조",
];

export const getProblem = (id: string) => problems.find((p) => p.id === id);
