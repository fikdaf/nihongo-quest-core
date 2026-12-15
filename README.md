# nihongo-quest-core

Headless TypeScript engine for gamified Japanese exam preparation.

Millions of people study Japanese to pass work visa exams such as JFT-Basic
(the Japan Foundation Test for Basic Japanese, required for the Specified
Skilled Worker route) and JLPT. Teachers and small schools build their own
study apps for these learners, and every one of them rewrites the same
plumbing: quest progression, XP, badges, exam sessions, timers, and scores.

This project is that plumbing as a small, tested, dependency free library.
You bring your own lessons and questions. The engine handles the rules.

**Live demo:** https://nihongo-quest-demo.pages.dev/ (20 sample questions, no install needed)

## Status

Early development. Version 0.3.0 ships the progression engine, the CBT exam
engine (locked sections, countdown, per section scoring, listening replay
rules), a furigana parser, weighted character counting for posts on X, JSON
question and quest pack schemas with a validator CLI, a free sample pack of
20 original questions, and a public demo. Publishing the package to npm and
growing real adoption are next on the roadmap below.

## Install

```bash
npm install nihongo-quest-core
```

Requires Node.js 20 or newer. The library is pure TypeScript compiled to
ES modules and has no runtime dependencies.

## Usage

```ts
import {
  completeQuest,
  resolveProgress,
  type BadgeDefinition,
  type QuestDefinition,
} from "nihongo-quest-core";

const quests: QuestDefinition[] = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  type: i + 1 === 30 ? "final_exam" : (i + 1) % 5 === 0 ? "checkpoint" : "lesson",
}));

const badges: BadgeDefinition[] = [
  { id: "bronze", unlockDay: 5, requires: [1, 2, 3, 4] },
];

let completed: number[] = [];
completed = completeQuest(1, completed);
completed = completeQuest(2, completed);

const state = resolveProgress(completed, { quests, badges });
// state.xp === 200
// state.currentDay === 3
// state.currentPhase === "foundation"
```

A runnable version of this example lives in
[`examples/progression.mjs`](examples/progression.mjs).

### API

- `resolveProgress(completedQuests, config)` returns the full state: XP,
  unlocked badges, current day, and current phase. Phases run from
  `foundation` (days 1 to 5) through `novice`, `adept`, `kanji`, and
  `workplace` to `career` (days 26 to 30).
- `completeQuest(day, completedQuests)` returns a new completed list and
  throws when the previous day is not done yet, so quests unlock in order.
- `canCompleteQuest(day, completedQuests)` checks the same rule without
  throwing.
- `calculateXp(completedQuests, quests)` sums XP by quest type: lesson 100,
  checkpoint 250, final exam 500.
- `getUnlockedBadges(completedQuests, badges)` lists unlocked badge ids.
- `parseProgressState(value)` validates a state loaded from storage, for
  example after a JSON round trip.

### CBT exam engine

```ts
import {
  advanceSection,
  answerQuestion,
  createExamSession,
  recordAudioPlay,
  scoreExam,
  submitExam,
} from "nihongo-quest-core";

let session = createExamSession(exam, Date.now());
session = answerQuestion(session, exam, "q1", "a", Date.now());
session = advanceSection(session, exam, Date.now()); // locks section one
session = recordAudioPlay(session, exam, "q3", Date.now()); // max 2 plays
session = submitExam(session, exam, Date.now());
const result = scoreExam(session, exam);
// result.sections: per section correct, total, answered, percent
// result.scaledScore: estimate on the exam scale, for example 10 to 250
// result.passed: against the exam passing score
```

Sections lock once left, one countdown covers the whole exam, answers after
time is up are refused, and listening audio refuses plays past its limit.
A runnable version lives in [`examples/cbt.mjs`](examples/cbt.mjs).

### Question packs and the validator CLI

Content ships as JSON packs. A pack has sections and questions with choices,
a correct choice, and an explanation. Validate any pack, hand written or AI
generated, before learners see it:

```bash
npx nihongo-quest validate my-pack.json
npx nihongo-quest validate my-quests.json --quest
```

The validator collects every problem instead of stopping at the first one,
so a broken pack can be fixed in one pass. In code, `validateQuestionPack`
and `validateQuestPack` return the same result, and `toExamDefinition`
turns a valid pack into a CBT exam. The bundled
[`examples/sample-pack.json`](examples/sample-pack.json) holds 20 original
beginner questions across vocabulary, grammar, reading, and listening, and
the static demo in the `demo` folder runs it in the browser.

### Furigana and text helpers

- `parseFurigana(text)` turns `漢字（かんじ）` and `{漢字|かんじ}` notation
  into text and ruby segments ready to render.
- `stripFurigana(text)` keeps the base text, `furiganaReading(text)` keeps
  the reading.
- `countWeighted(text)` counts post length the way X does, with CJK
  characters weighing double and URLs weighing 23.

## Roadmap

1. Progression engine: XP, badges, phases, ordered unlocking. Done in 0.1.0.
2. CBT exam engine: locked sections in exam order, a single countdown,
   per section scoring with a total score estimate, and listening questions
   that can be replayed at most twice, mirroring real JFT-Basic conditions.
   Done in 0.2.0.
3. Furigana parser: annotated Japanese text to structured ruby segments.
   Done in 0.2.0, together with weighted character counting for X posts.
4. Question schema and validator CLI: a strict JSON format for questions
   and quests, so content written by teachers or generated with AI tools
   can be checked automatically before it reaches learners. Done in 0.3.0.
5. Public demo: a static web demo using the engine with free sample
   questions. Done in 0.3.0, see the demo folder.

## Who this is for

- Teachers and training schools preparing learners for JFT-Basic or JLPT who
  want a study app without rebuilding progression and exam rules.
- Developers building Japanese learning tools who need tested rules for
  gamified study paths.
- Anyone generating practice questions with AI who wants a schema and a
  validator to keep that content consistent.

## Ringkasan bahasa Indonesia

nihongo-quest-core adalah mesin TypeScript untuk aplikasi belajar bahasa
Jepang bergaya quest, terutama persiapan ujian JFT-Basic dan JLPT. Versi
0.1.0 berisi mesin progres: XP, badge, fase belajar 30 hari, dan aturan
quest terbuka berurutan. Berikutnya mesin simulasi CBT, parser furigana,
serta skema dan validator soal JSON. Materi dan soal sepenuhnya milik
pengguna library ini, engine hanya mengatur aturannya.

## Contributing

Issues and pull requests are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md) for how to run the tests and what makes
a good contribution. Please also read the
[Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT. See [LICENSE](LICENSE).

This project is not affiliated with the Japan Foundation, Prometric, or any
exam provider. JFT-Basic and JLPT are names of third party exams, used here
only to describe the study formats this engine supports.
