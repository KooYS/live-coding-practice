import type { Problem } from "../types";
import { trafficLight } from "./traffic-light";
import { useIntervalProblem } from "./use-interval";
import { useMediaQueryProblem } from "./use-media-query";
import { useLocalStorageProblem } from "./use-local-storage";
import { useHistoryProblem } from "./use-history";
import { toast } from "./toast";
import { optimisticLike } from "./optimistic-like";
import { asyncValidation } from "./async-validation";
import { polling } from "./polling";
import { infiniteScroll } from "./infinite-scroll";
import { uploadQueue } from "./upload-queue";

export const hookProblems: Problem[] = [
  trafficLight,
  useIntervalProblem,
  useMediaQueryProblem,
  useLocalStorageProblem,
  useHistoryProblem,
  toast,
  optimisticLike,
  asyncValidation,
  polling,
  infiniteScroll,
  uploadQueue,
];
