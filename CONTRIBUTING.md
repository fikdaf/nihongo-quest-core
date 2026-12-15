# Contributing

Thanks for helping build nihongo-quest-core. This project exists so teachers
and developers preparing learners for JFT-Basic and JLPT do not have to
rebuild the same progression and exam rules.

## Development setup

Requires Node.js 20 or newer.

```bash
npm install
npm run ci
```

`npm run ci` typechecks the code, builds it, and runs the test suite. All
three must pass before a pull request is merged, and CI runs the same
command on every push and pull request.

## Making changes

- Open an issue first for anything larger than a small fix, so the design
  can be discussed before code is written.
- Keep the library dependency free at runtime. Dev dependencies need a
  clear reason.
- Every behavior change needs a test. Tests live next to the code in
  `src/*.test.ts` and run with the built in Node test runner.
- The engine stays headless: no UI, no storage, no network, no lesson
  content in this repository. Sample content must be original and free to
  redistribute.
- Update the README and CHANGELOG when the public API changes.

## Commit messages

Use short conventional style prefixes: `feat:`, `fix:`, `docs:`, `test:`,
`ci:`, `chore:`. One logical change per commit.

## Reporting bugs

Use the bug report template and include the smallest code sample that
reproduces the problem, plus your Node.js version.

## Code of conduct

Participation in this project follows the
[Code of Conduct](CODE_OF_CONDUCT.md).
