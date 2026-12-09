// Plan rules, re-exported from one place. Each concern lives in its own module under lib/rules/:
//   units      currencies, limits, time/date helpers, money formatting
//   input      validation of what the user typed
//   normalize  clean-up of model output
//   checks     the deterministic checks Examiner runs on every draft
//   guards     budget and checklist guards that run after every fix
//   repair     the last-resort safety net

export * from "./rules/units";
export * from "./rules/input";
export * from "./rules/normalize";
export * from "./rules/checks";
export * from "./rules/guards";
export * from "./rules/repair";
