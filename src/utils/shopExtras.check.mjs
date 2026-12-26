// Run: node src/utils/shopExtras.check.mjs
import assert from "node:assert/strict";
import { checkAlias, checkPhone, toList } from "./shopExtras.js";

assert.deepEqual(toList('["a"]'), ["a"]);
assert.deepEqual(toList(["a"]), ["a"]);
assert.deepEqual(toList(null), []);
assert.deepEqual(toList("roto"), []);

assert.equal(checkAlias("  lo de   Mallmann ", [], "Siete Fuegos").value, "lo de Mallmann");
for (const [draft, list] of [["", []], ["***", []], ["siete fuégos", []], ["LO DE MALLMANN", ["lo de Mallmann"]], ["x", Array(20).fill("y")]]) {
  assert.ok(checkAlias(draft, list, "Siete Fuegos").error, draft);
}

assert.equal(checkPhone("+5492944123456", [], "").value, "+5492944123456");
assert.ok(checkPhone("", [], "").error);
assert.ok(checkPhone("2944123456", [], "").error);
assert.ok(checkPhone("+5492944123456", ["+54 9 294 412-3456"], "").error);
assert.ok(checkPhone("+5492944123456", [], "+5492944123456").error);
console.log("shopExtras OK");
