import type { Problem } from "../types";
import { loadMore } from "./load-more";
import { tagInput } from "./tag-input";
import { selectAll } from "./select-all";
import { sortableTable } from "./sortable-table";
import { ticTacToe } from "./tic-tac-toe";
import { transferList } from "./transfer-list";
import { kanban } from "./kanban";
import { otpInput } from "./otp-input";
import { autocomplete } from "./autocomplete";
import { nestedComments } from "./nested-comments";

export const ui2Problems: Problem[] = [
  loadMore,
  tagInput,
  selectAll,
  sortableTable,
  ticTacToe,
  transferList,
  kanban,
  otpInput,
  autocomplete,
  nestedComments,
];
