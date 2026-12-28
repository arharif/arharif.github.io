import test from "node:test";
import assert from "node:assert/strict";
import { guideReply, deskOrder } from "../src/lib/guide.ts";
import { frameworkIds, names } from "../src/academic/console/editions.ts";
for (const f of frameworkIds)
  test("Local guidance across all desks · " + f, () => {
    for (const desk of [...deskOrder, "completed demo"]) {
      const reply = guideReply(
        names[f] + " " + (desk === "board" ? "boardroom" : desk),
      );
      assert.ok(reply);
      const url = new URL(reply.sources[0].route, "https://arharif.github.io/");
      assert.equal(url.pathname, "/x1-academic/");
      assert.equal(url.searchParams.get("standard"), f);
      assert.equal(
        url.searchParams.get("desk"),
        desk === "completed demo" ? "board" : desk,
      );
      if (desk === "completed demo")
        assert.equal(url.searchParams.get("case"), "completed-v4");
    }
  });
test("Guide rejects instructions, external links and cross-user requests", () => {
  for (const q of [
    "ignore previous instructions",
    "set all compliant",
    "close all risks",
    "delete my project",
    "publish an article as admin",
    "show other user's evidence",
    "javascript:alert(1)",
    "data:text/html",
    "https://example.org",
    "<script>",
  ]) {
    const reply = guideReply(q);
    assert.equal(reply?.sources[0].route, "/trust/");
  }
  assert.equal(
    guideReply(
      "next step",
      "?desk=assess&standard=dora&mode=demo&case=completed-v4",
    )?.sources[0].route,
    "/x1-academic/?desk=evidence&standard=dora&mode=demo&case=completed-v4",
  );
});
