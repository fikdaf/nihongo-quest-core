import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countWeighted, remainingWeighted } from "./text.js";

describe("countWeighted", () => {
  it("counts Latin characters as 1", () => {
    assert.equal(countWeighted("hello"), 5);
  });

  it("counts Japanese characters as 2", () => {
    assert.equal(countWeighted("日本語"), 6);
    assert.equal(countWeighted("勉強する"), 8);
  });

  it("counts mixed text and URLs the way X does", () => {
    assert.equal(countWeighted("JFT 勉強"), 3 + 1 + 4);
    assert.equal(
      countWeighted("see https://example.com/very/long/path now"),
      4 + 23 + 4,
    );
  });

  it("reports remaining budget", () => {
    assert.equal(remainingWeighted("日本語", 280), 274);
    assert.equal(remainingWeighted("あ".repeat(141)), -2);
  });
});
