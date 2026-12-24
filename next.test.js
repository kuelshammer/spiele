import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFirst } from './shared/next.js';

test('the loser begins the next round, whoever began before', () => {
  for (const first of [1, 2]) {
    assert.equal(nextFirst(first, [1, 0], 1), 2);
    assert.equal(nextFirst(first, [0, 1], 2), 1);
  }
});
test('after draws the last loser begins; without a loser the players change', () => {
  let first = nextFirst(1, [0, 0], 0);
  assert.equal(first, 2);
  first = nextFirst(first, [0, 0], 0);
  assert.equal(first, 1);
  first = nextFirst(first, [0, 1], 2);
  assert.equal(first, 1);
  first = nextFirst(first, [0, 1], 0);
  assert.equal(nextFirst(first, [0, 1], 0), 1);
});
