import { test } from "node:test";
import assert from "node:assert/strict";
import { applyConditions, evalCondition } from "../src/lib/conditions";
import type { Condition, ConditionOp, DesignItem } from "../src/types";

const cond = (op: ConditionOp, value = ""): Condition => ({ id: "c", field: "x", op, value });

test("text comparisons ignore case and surrounding spaces", () => {
  assert.equal(evalCondition(cond("equals", "Staff"), "  staff "), true);
  assert.equal(evalCondition(cond("contains", "ff"), "Staff"), true);
  assert.equal(evalCondition(cond("startsWith", "st"), "Staff"), true);
  assert.equal(evalCondition(cond("endsWith", "AF"), "Staff"), false);
  assert.equal(evalCondition(cond("oneOf", "a, b ,Staff"), "staff"), true);
});
test("numbers compare as numbers, not as text", () => {
  assert.equal(evalCondition(cond("gt", "9"), "10"), true, "10 is more than 9 (as text it would not be)");
  assert.equal(evalCondition(cond("lte", "$1,000"), "999"), true);
  assert.equal(evalCondition(cond("gt", "1"), ""), false, "an empty value is never greater");
});
test("dates compare as dates", () => {
  assert.equal(evalCondition(cond("lt", "2026-12-01"), "2026-03-05"), true);
});
test("empty and not-empty", () => {
  assert.equal(evalCondition(cond("empty"), "   "), true);
  assert.equal(evalCondition(cond("notEmpty"), "x"), true);
});

const base = (extra: Partial<DesignItem> = {}): DesignItem => ({ id: "a", type: "text", x: 0, y: 0, w: 1, h: 1, text: "t", visible: true, ...extra } as DesignItem);
test("a rule hides or restyles an object only for records that match", () => {
  const item = base({
    rules: [{ id: "r", when: { match: "all", conditions: [{ id: "c", field: "role", op: "equals", value: "VIP" }] }, effects: { visible: false } }],
  });
  assert.equal(applyConditions([item], { role: "VIP" })[0].visible, false);
  assert.equal(applyConditions([item], { role: "Guest" })[0].visible, true);
});
test("while editing, a hidden object stays visible and is marked", () => {
  const item = base({ rules: [{ id: "r", when: null, effects: { visible: false } }] });
  const [shown] = applyConditions([item], {}, undefined, true);
  assert.equal(shown.visible, true);
  assert.equal(shown._ruleHidden, true);
});
test("items without rules are returned untouched", () => {
  const list = [base()];
  assert.equal(applyConditions(list, {}), list);
});
