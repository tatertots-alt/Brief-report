/**
 * Unit tests for Step 4: verify.ts.
 *
 * What goes in: Synthetic raw extracted items and original request text.
 * What comes out: Pass/fail assertions confirming hallucinated quotes are dropped.
 * Why it exists: Protects BriefReady's core promise that invented quotes can never be Confirmed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyQuotes } from './verify.ts';
import type { RawExtractedItem } from '../../shared/types.ts';

test('verifies an exact verbatim quote and records character positions', () => {
  const original = 'We need Stripe payments and a contact page by Friday.';
  const raw: RawExtractedItem[] = [
    {
      category: 'constraint',
      statement: 'Stripe payments required.',
      quote: 'Stripe payments',
      impactOnScope: 4,
    },
  ];

  const [verified] = verifyQuotes(raw, original);
  assert.equal(verified.quoteVerified, true);
  assert.equal(verified.quote, 'Stripe payments');
  assert.equal(verified.start, original.indexOf('Stripe payments'));
  assert.equal(verified.end, original.indexOf('Stripe payments') + 'Stripe payments'.length);
  assert.equal(verified.quoteDroppedReason, null);
});

test('verifies a quote case-insensitively while preserving original casing', () => {
  const original = 'Keep our existing domain oakandcrumb.com.';
  const raw: RawExtractedItem[] = [
    {
      category: 'constraint',
      statement: 'Keep oakandcrumb.com.',
      quote: 'keep our existing domain oakandcrumb.com',
    },
  ];

  const [verified] = verifyQuotes(raw, original);
  assert.equal(verified.quoteVerified, true);
  assert.equal(verified.quote, 'Keep our existing domain oakandcrumb.com');
});

test('drops paraphrased or invented quotes so they cannot be Confirmed', () => {
  const original = 'We need a homepage and contact page.';
  const raw: RawExtractedItem[] = [
    {
      category: 'constraint',
      statement: 'Budget is $10,000.',
      quote: 'our budget is $10,000',
    },
    {
      category: 'deliverable',
      statement: 'Homepage and contact page.',
      quote: 'homepage ... contact page',
    },
  ];

  const results = verifyQuotes(raw, original);
  assert.equal(results[0].quoteVerified, false);
  assert.equal(results[0].quote, null);
  assert.equal(results[0].start, null);
  assert.equal(results[0].end, null);
  assert.ok(results[0].quoteDroppedReason);

  assert.equal(results[1].quoteVerified, false);
  assert.equal(results[1].quote, null);
});

test('marks empty quote as unverified with null quote', () => {
  const original = 'Build a menu page.';
  const raw: RawExtractedItem[] = [
    {
      category: 'date',
      statement: 'Launch next month.',
      quote: '   ',
    },
  ];

  const [verified] = verifyQuotes(raw, original);
  assert.equal(verified.quoteVerified, false);
  assert.equal(verified.quote, null);
});
