/**
 * Unit tests for Step 5: classify.ts.
 *
 * What goes in: Verified items paired with rule-based vague flags.
 * What comes out: Pass/fail assertions confirming Confirmed, Unclear, and Missing classification rules.
 * Why it exists: Ensures BriefReady never marks vague, contradictory, or unverified claims as Confirmed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyItems } from './classify.ts';
import { detectVagueness } from './vagueness.ts';
import { verifyQuotes } from './verify.ts';

test('marks a verified, specific quote as Confirmed', () => {
  const original = 'We will use Stripe for payments and keep oakandcrumb.com.';
  const vagueFlags = detectVagueness(original);
  const verified = verifyQuotes(
    [
      {
        category: 'constraint',
        statement: 'Use Stripe for payments.',
        quote: 'use Stripe for payments',
        impactOnScope: 4,
      },
    ],
    original
  );

  const [classified] = classifyItems(verified, vagueFlags);
  assert.equal(classified.status, 'Confirmed');
  assert.equal(classified.uncertainty, 1);
  assert.equal(classified.suggestedQuestion, null);
});

test('marks a verified quote with vague language as Unclear', () => {
  const original = 'We need a modern website redesign ASAP.';
  const vagueFlags = detectVagueness(original);
  const verified = verifyQuotes(
    [
      {
        category: 'deliverable',
        statement: 'Modern website redesign.',
        quote: 'modern website redesign',
        impactOnScope: 5,
      },
    ],
    original
  );

  const [classified] = classifyItems(verified, vagueFlags);
  assert.equal(classified.status, 'Unclear');
  assert.ok(classified.relatedVagueFlags.length > 0);
  assert.ok(classified.suggestedQuestion);
});

test('marks a verified quote with a contradiction note as Unclear', () => {
  const original = 'Launch on 10 March. Actually launch in June.';
  const vagueFlags = detectVagueness(original);
  const verified = verifyQuotes(
    [
      {
        category: 'date',
        statement: 'Launch date conflict between March and June.',
        quote: 'Launch on 10 March.',
        contradictionNote: 'Later sentence asks to launch in June instead.',
        impactOnScope: 5,
      },
    ],
    original
  );

  const [classified] = classifyItems(verified, vagueFlags);
  assert.equal(classified.status, 'Unclear');
  assert.equal(classified.uncertainty, 5);
  assert.match(classified.statusReason, /contradict/i);
});

test('marks an unverified quote as Missing even when the statement looks specific', () => {
  const original = 'We need a homepage and a menu page.';
  const vagueFlags = detectVagueness(original);
  const verified = verifyQuotes(
    [
      {
        category: 'constraint',
        statement: 'Fixed budget of $5,000.',
        quote: 'budget is $5,000 fixed',
        impactOnScope: 5,
      },
    ],
    original
  );

  const [classified] = classifyItems(verified, vagueFlags);
  assert.equal(classified.status, 'Missing');
  assert.equal(classified.quote, null);
  assert.equal(classified.uncertainty, 5);
});
