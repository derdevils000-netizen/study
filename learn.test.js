import assert from "node:assert/strict";
import test from "node:test";
import { extract, learn } from "./learn.js";

test("keeps a short introductory definition after a heading, in source order", () => {
  const definition = "빛은 전자기파이다.";
  const notes = [
    "빛과 색",
    definition,
    "가시광선은 사람의 눈으로 볼 수 있는 전자기파를 말한다.",
    "가시광선 중 파장이 가장 긴 빛은 빨간색이다.",
    "가시광선 중 파장이 가장 짧은 빛은 보라색이다.",
  ];
  const { summary } = learn(notes.join("\n"));
  assert.equal(summary.length, 2);
  assert.equal(summary[0], definition);
  assert.ok(notes.indexOf(summary[1]) > 1);
});

test("masks a term with its particles intact, not a substring of a compound", () => {
  const line = "원자는 원자핵을 포함하며 분자는 원자로 이루어진다.";
  const { cards } = learn(line);
  assert.deepEqual(cards, [
    {
      line,
      answer: "원자",
      question: "[     ]는 원자핵을 포함하며 분자는 [     ]로 이루어진다.",
    },
  ]);
});

test("skips grammatical fragments when the text contains a usable term", () => {
  const { cards } = learn("그리고 하는 것은 있다. 있는 것은 세포이다.");
  assert.deepEqual(
    cards.map((card) => card.answer),
    ["세포"],
  );
});

test("preserves English terms within other words", () => {
  const { cards } = learn("The cat and the caterpillar.");
  assert.equal(cards[0].question, "The [     ] and the caterpillar.");
});

test("short text still has a reversible blank, even when filtered", () => {
  for (const text of ["빛", "한다.", "The", "42", "물은 H2O이다."]) {
    const {
      cards: [card],
    } = learn(text);
    assert.ok(card.answer);
    assert.ok(card.question.includes("[     ]"));
    assert.equal(card.question.replaceAll("[     ]", card.answer), text);
  }
  assert.deepEqual(learn("   "), { summary: [], cards: [] });
});

test("reads SRT and WebVTT without cue numbers, timestamps or repeated lines", async () => {
  const srt = new File(
    [
      "1\r\n00:00:00,000 --> 00:00:01,100\r\n<b>첫 줄</b>\r\n\r\n2\r\n00:00:01,100 --> 00:00:03,400\r\n다음 줄",
    ],
    "수업.SRT",
  );
  const vtt = new File(
    [
      "WEBVTT\n\nNOTE private\n\nintro\n00:00.000 --> 00:01.100 align:start\n<c>첫 줄</c>\n\n00:01.100 --> 00:03.400\n첫 줄\n다음 줄",
    ],
    "강의.vtt",
  );
  for (const file of [srt, vtt]) {
    assert.equal(await extract(file), "첫 줄\n다음 줄");
  }
});
