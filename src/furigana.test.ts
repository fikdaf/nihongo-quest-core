import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { furiganaReading, parseFurigana, stripFurigana } from "./furigana.js";

describe("parseFurigana", () => {
  it("parses parenthesized readings after kanji", () => {
    assert.deepEqual(parseFurigana("漢字（かんじ）を勉強（べんきょう）する"), [
      { type: "ruby", base: "漢字", reading: "かんじ" },
      { type: "text", value: "を" },
      { type: "ruby", base: "勉強", reading: "べんきょう" },
      { type: "text", value: "する" },
    ]);
  });

  it("parses explicit notation with any base text", () => {
    assert.deepEqual(parseFurigana("{日本語|にほんご}の{先生|せんせい}"), [
      { type: "ruby", base: "日本語", reading: "にほんご" },
      { type: "text", value: "の" },
      { type: "ruby", base: "先生", reading: "せんせい" },
    ]);
  });

  it("leaves plain text untouched", () => {
    assert.deepEqual(parseFurigana("こんにちは"), [
      { type: "text", value: "こんにちは" },
    ]);
  });
});

describe("stripFurigana and furiganaReading", () => {
  it("keeps bases or readings respectively", () => {
    const text = "今日（きょう）は{学校|がっこう}へ行きます";
    assert.equal(stripFurigana(text), "今日は学校へ行きます");
    assert.equal(furiganaReading(text), "きょうはがっこうへ行きます");
  });
});
