import type { Problem } from "../types";
import { jsClassnames } from "./classnames";
import { jsFlatten } from "./flatten";
import { jsGet } from "./get";
import { jsCurry } from "./curry";
import { jsMemoize } from "./memoize";
import { jsDeepEqual } from "./deep-equal";
import { jsDeepClone } from "./deep-clone";
import { jsDebounce } from "./debounce";
import { jsPromiseAll } from "./promise-all";
import { jsThrottle } from "./throttle";
import { jsEventEmitter } from "./event-emitter";
import { jsLruCache } from "./lru-cache";
import { jsRetry } from "./retry";
import { jsPromisePool } from "./promise-pool";

export const jsProblems: Problem[] = [
  jsClassnames,
  jsFlatten,
  jsGet,
  jsCurry,
  jsMemoize,
  jsDeepEqual,
  jsDeepClone,
  jsDebounce,
  jsPromiseAll,
  jsThrottle,
  jsEventEmitter,
  jsLruCache,
  jsRetry,
  jsPromisePool,
];
