# Changelog

All notable changes to this project are documented here. The format follows
Keep a Changelog, and versions follow semantic versioning.

## [Unreleased]

- CBT exam engine, furigana parser, and question schema validator are on
  the roadmap. See the README.

## [0.1.0] - 2026-12-15

### Added

- Progression engine for a 30 day study quest: `resolveProgress`,
  `completeQuest`, `canCompleteQuest`, `calculateXp`, and
  `getUnlockedBadges`.
- XP by quest type (lesson 100, checkpoint 250, final exam 500), six study
  phases from foundation to career, and ordered quest unlocking.
- `parseProgressState` to validate progress states loaded from storage.
- Test suite, CI workflow, contribution guide, and issue templates.
