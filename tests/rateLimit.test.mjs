import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../rateLimit.ts';

test('blocks over the limit per key and resets after the window', () => {
  let t = 0;
  const allow = createRateLimiter(2, 100, () => t);
  assert.deepEqual([allow('a'), allow('a'), allow('a'), allow('b')], [true, true, false, true]);
  t = 100;
  assert.equal(allow('a'), true);
});
