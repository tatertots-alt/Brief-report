/**
 * Unit tests for Step 2: vagueness.ts.
 *
 * What goes in: Sample client phrases containing vague or concrete words.
 * What comes out: Pass/fail assertions verifying positions, reasons, and follow-up questions.
 * Why it exists: Keeps rule-based vagueness detection accurate and predictable.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { detectVagueness } from './vagueness.ts';

test('detects required vague terms with exact offsets, reasons, and questions', () => {
  const text = 'We need a modern, simple site quickly, ideally ASAP or soon, with some pages, etc.';
  const flags = detectVagueness(text);
  const words = flags.map((f) => f.word);

  for (const expected of ['modern', 'simple', 'quickly', 'asap', 'soon', 'some', 'etc']) {
    assert.ok(words.includes(expected), `Expected to detect "${expected}", got: ${words.join(', ')}`);
  }

  for (const flag of flags) {
    assert.equal(text.slice(flag.start, flag.end), flag.matchedText);
    assert.ok(flag.reason.length > 10);
    assert.ok(flag.followUpQuestion.endsWith('?'));
  }
});

test('returns flags sorted in ascending character order without overlaps', () => {
  const text = 'Keep it clean and not too expensive, maybe around $5k or so.';
  const flags = detectVagueness(text);

  assert.ok(flags.length >= 4);
  for (let i = 1; i < flags.length; i += 1) {
    assert.ok(
      flags[i].start >= flags[i - 1].end,
      `Flag ${flags[i].word} overlaps with ${flags[i - 1].word}`
    );
  }
});

test('returns an empty array for empty or specific concrete text', () => {
  assert.deepEqual(detectVagueness(''), []);
  assert.deepEqual(detectVagueness('   '), []);
  assert.deepEqual(
    detectVagueness('Deliver 4 static pages using Stripe Checkout on oakandcrumb.com by 15 May 2027.'),
    []
  );
});

test('uses word boundaries to avoid false positives inside longer words', () => {
  const text = 'We want to modernise our billing workflow with a faster invoice export.';
  const flags = detectVagueness(text);
  assert.equal(flags.length, 0);
});
