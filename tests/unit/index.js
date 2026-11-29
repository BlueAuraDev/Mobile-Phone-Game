// Lets `node --test tests/unit` (the command in docs/ARCHITECTURE.md) run the
// whole suite on Node 22, which treats a bare directory argument as a single
// test file. Each suite is also runnable on its own (`node --test` picks up
// *.test.mjs). Keep this list in sync when adding a suite.
import './rng.test.mjs';
import './grid.test.mjs';
import './charms.test.mjs';
import './run.test.mjs';
import './unlocks.test.mjs';
import './storage.test.mjs';
import './time.test.mjs';
