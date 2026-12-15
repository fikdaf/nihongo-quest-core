// Run after building: npm run build && node examples/cbt.mjs
import {
  advanceSection,
  answerQuestion,
  createExamSession,
  recordAudioPlay,
  scoreExam,
  submitExam,
} from "../dist/index.js";

const exam = {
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

const now = Date.now();
let session = createExamSession(exam, now);
session = answerQuestion(session, exam, "q1", "a", now);
session = answerQuestion(session, exam, "q2", "b", now);
session = advanceSection(session, exam, now);
session = recordAudioPlay(session, exam, "q3", now);
session = answerQuestion(session, exam, "q3", "c", now);
session = answerQuestion(session, exam, "q4", "x", now);
session = submitExam(session, exam, now);

console.log(scoreExam(session, exam));
// correct: 3 of 4, scaledScore: 190, passed: false
