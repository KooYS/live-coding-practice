import type { Problem } from "../types";
import { renderProps } from "./render-props";
import { uncontrolledForm } from "./uncontrolled-form";
import { imperativeHandle } from "./imperative-handle";
import { controlledUncontrolled } from "./controlled-uncontrolled";
import { containerPresentational } from "./container-presentational";
import { compoundTabs } from "./compound-tabs";
import { headlessHook } from "./headless-hook";
import { stateReducer } from "./state-reducer";

export const patternProblems: Problem[] = [
  renderProps,
  uncontrolledForm,
  imperativeHandle,
  controlledUncontrolled,
  containerPresentational,
  compoundTabs,
  headlessHook,
  stateReducer,
];
