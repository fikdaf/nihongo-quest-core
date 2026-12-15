# Changelog

All notable changes to this project are documented here. The format follows
Keep a Changelog, and versions follow semantic versioning.

## [Unreleased]

- Question schema validator and public demo are on the roadmap. See the
  README.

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
