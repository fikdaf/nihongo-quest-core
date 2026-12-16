# Changelog

All notable changes to this project are documented here. The format follows
Keep a Changelog, and versions follow semantic versioning.

## [Unreleased]

- Adoption work with teachers and learners is next. See the README.

## [1.0.0] - 2026-12-16

### Added

- First stable release of the full engine: progression, CBT exams,
  furigana parsing, weighted text counting, question and quest pack
  schemas, and the validator CLI.
- Installable PWA demo with offline support.

### Changed

- The published package no longer includes test files.

## [0.3.0] - 2026-12-15

### Added

- JSON question pack and quest pack schemas with validators that collect
  every problem in one pass, ready to gate hand written or AI generated
  content.
- `nihongo-quest validate` CLI for pack files, with a `--quest` mode.
- `toExamDefinition` bridge from a validated pack to the CBT engine.
- Sample pack of 20 original beginner questions and a static browser demo
  that runs it.

## [0.2.0] - 2026-12-15

### Added

- CBT exam engine: ordered sections that lock once left, one whole exam
  countdown, per section scoring with a scaled total estimate and pass or
  fail, and listening audio replay limits.
- Furigana parser for parenthesized and explicit notation, plus base text
  and reading extraction.
- Weighted character counting for posts on X, where CJK characters count
  double and URLs count 23.

## [0.1.0] - 2026-12-15

### Added

- Progression engine for a 30 day study quest: `resolveProgress`,
  `completeQuest`, `canCompleteQuest`, `calculateXp`, and
  `getUnlockedBadges`.
- XP by quest type (lesson 100, checkpoint 250, final exam 500), six study
  phases from foundation to career, and ordered quest unlocking.
- `parseProgressState` to validate progress states loaded from storage.
- Test suite, CI workflow, contribution guide, and issue templates.
