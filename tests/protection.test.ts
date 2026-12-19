import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
test("connected release preserves gateway, About, existing content and publishing files", () => {
  for (const line of readFileSync("docs/connected/protected.sha256", "utf8").trim().split("\n")) {
    const [expected, path] = line.split("  ");
    assert.equal(createHash("sha256").update(readFileSync(path)).digest("hex"), expected, path);
  }
});
