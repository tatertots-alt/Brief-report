/**
 * Single Vercel serverless function for BriefReady (POST /api/analyse).
 *
 * What goes in: JSON body { text: string } (max 5,000 chars).
 * What comes out: JSON AnalysisResult from the same 8-step truth pipeline.
 * Why it exists: Allows one-click Vercel deployment while keeping the AI key off GitHub and the browser.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import { runPipeline } from '../server/pipeline/runPipeline';
import { checkRateLimit } from '../server/rateLimit';
import { MAX_REQUEST_CHARS } from '../shared/types';

interface VercelRequest extends IncomingMessage {
  body?: { text?: unknown };
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Use POST /api/analyse to analyse a request.' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() || 'unknown';
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: `Too many requests right now. Please wait ${rate.retryAfterSec} seconds and try again.`,
    });
    return;
  }

  const rawInput = req.body?.text;
  if (typeof rawInput !== 'string' || rawInput.trim().length === 0) {
    res.status(400).json({ error: 'Please paste a client request first, or click "Try an example".' });
    return;
  }

  if (rawInput.length > MAX_REQUEST_CHARS) {
    res.status(400).json({
      error: `That request is too long (${rawInput.length.toLocaleString()} characters). Please keep it under ${MAX_REQUEST_CHARS.toLocaleString()} characters.`,
    });
    return;
  }

  try {
    // Privacy rule: never log rawInput.
    const result = await runPipeline(rawInput);
    res.status(200).json(result);
  } catch {
    res.status(500).json({ error: 'Something went wrong while analysing your request. Please try again.' });
  }
}
