import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  advanceSection,
  answerQuestion,
  audioPlaysLeft,
  canAnswerQuestion,
  createExamSession,
  isExpired,
  recordAudioPlay,
  remainingSeconds,
  scoreExam,
  submitExam,
  validateExamDefinition,
  type ExamDefinition,
} from "./cbt.js";

const exam: ExamDefinition = {
  id: "sample-jft",
  title: "Sample JFT style exam",
  durationSeconds: 3600,
  passingScore: 200,
  scoreScale: { min: 10, max: 250 },
  sections: [
    { id: "vocab", title: "Vocabulary" },
    { id: "listening", title: "Listening" },
  ],
  questions: [
    { id: "q1", sectionId: "vocab", correctAnswer: "a" },
    { id: "q2", sectionId: "vocab", correctAnswer: "b" },
    { id: "q3", sectionId: "listening", correctAnswer: "c", hasAudio: true },
    { id: "q4", sectionId: "listening", correctAnswer: "d", hasAudio: true },
  ],
};

const T0 = 1_700_000_000_000;

describe("validateExamDefinition", () => {
  it("accepts a well formed exam", () => {
    validateExamDefinition(exam);
  });

  it("rejects duplicate ids and unknown sections", () => {
    assert.throws(
      () =>
        validateExamDefinition({
          ...exam,
          questions: [...exam.questions, exam.questions[0]!],
        }),
      /duplicate question id/,
    );
    assert.throws(
      () =>
        validateExamDefinition({
          ...exam,
          questions: [{ id: "x", sectionId: "nope", correctAnswer: "a" }],
        }),
      /unknown section/,
    );
  });
});

describe("section locking", () => {
  it("only allows answering the current section", () => {
    let session = createExamSession(exam, T0);
    assert.equal(canAnswerQuestion(session, exam, "q1", T0), true);
    assert.equal(canAnswerQuestion(session, exam, "q3", T0), false);
    assert.throws(
      () => answerQuestion(session, exam, "q3", "c", T0),
      /not in the current section/,
    );
    session = answerQuestion(session, exam, "q1", "a", T0);
    session = advanceSection(session, exam, T0);
    assert.equal(canAnswerQuestion(session, exam, "q1", T0), false);
    assert.equal(canAnswerQuestion(session, exam, "q3", T0), true);
    assert.throws(() => advanceSection(session, exam, T0), /last section/);
  });
});

describe("countdown", () => {
  it("tracks remaining time and expiry", () => {
    const session = createExamSession(exam, T0);
    assert.equal(remainingSeconds(session, exam, T0), 3600);
    assert.equal(remainingSeconds(session, exam, T0 + 600_000), 3000);
    assert.equal(isExpired(session, exam, T0 + 3_600_000), true);
    assert.throws(
      () => answerQuestion(session, exam, "q1", "a", T0 + 3_600_000),
      /time is up/,
    );
  });
});

describe("listening replay limit", () => {
  it("allows two plays by default, then refuses", () => {
    let session = createExamSession(exam, T0);
    session = advanceSection(session, exam, T0);
    assert.equal(audioPlaysLeft(session, exam, "q3"), 2);
    session = recordAudioPlay(session, exam, "q3", T0);
    session = recordAudioPlay(session, exam, "q3", T0);
    assert.equal(audioPlaysLeft(session, exam, "q3"), 0);
    assert.throws(
      () => recordAudioPlay(session, exam, "q3", T0),
      /replay limit/,
    );
    assert.equal(audioPlaysLeft(session, exam, "q1"), null);
  });
});

describe("scoring", () => {
  it("reports per section scores and a scaled estimate", () => {
    let session = createExamSession(exam, T0);
    session = answerQuestion(session, exam, "q1", "a", T0);
    session = answerQuestion(session, exam, "q2", "x", T0);
    session = advanceSection(session, exam, T0);
    session = answerQuestion(session, exam, "q3", "c", T0);
    session = answerQuestion(session, exam, "q4", "d", T0);
    session = submitExam(session, exam, T0 + 60_000);
    const result = scoreExam(session, exam);
    assert.equal(result.correct, 3);
    assert.equal(result.total, 4);
    assert.equal(result.sections[0]?.correct, 1);
    assert.equal(result.sections[1]?.correct, 2);
    assert.equal(result.scaledScore, 190);
    assert.equal(result.passed, false);
  });

  it("passes at the passing score and refuses double submission", () => {
    let session = createExamSession(exam, T0);
    session = answerQuestion(session, exam, "q1", "a", T0);
    session = answerQuestion(session, exam, "q2", "b", T0);
    session = advanceSection(session, exam, T0);
    session = answerQuestion(session, exam, "q3", "c", T0);
    session = answerQuestion(session, exam, "q4", "d", T0);
    session = submitExam(session, exam, T0);
    assert.equal(scoreExam(session, exam).scaledScore, 250);
    assert.equal(scoreExam(session, exam).passed, true);
    assert.throws(() => submitExam(session, exam, T0), /already submitted/);
  });
});
