/**
 * BriefReady full-stack Express server (used for local development and preview).
 *
 * What goes in: HTTP requests from the React client (POST /api/analyse).
 * What comes out: Live SSE progress events and the final AnalysisResult JSON.
 * Why it exists: Keeps the AI API key server-side, enforces size/rate limits, and never logs pasted text.
 */

import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPipeline } from './server/pipeline/runPipeline.ts';
import { checkRateLimit } from './server/rateLimit.ts';
import { MAX_REQUEST_CHARS, type PipelineProgressEvent } from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MIN_REQUEST_CHARS = 5;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '40kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'BriefReady' });
});

function writeSseEvent(res: Response, payload: PipelineProgressEvent): void {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

app.post('/api/analyse', async (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: `Too many requests right now. Please wait ${rate.retryAfterSec} seconds and try again.`,
    });
    return;
  }

  const rawInput = req.body?.text;
  if (typeof rawInput !== 'string') {
    res.status(400).json({ error: 'Please paste your project request as plain text.' });
    return;
  }

  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    res.status(400).json({
      error: 'Please paste a client request first, or try "Clear request" or "Messy request".',
    });
    return;
  }

  if (trimmed.length < MIN_REQUEST_CHARS) {
    res.status(400).json({
      error: 'Please paste at least a short sentence so BriefReady has something to analyse.',
    });
    return;
  }

  if (rawInput.length > MAX_REQUEST_CHARS) {
    res.status(400).json({
      error: `That request is too long (${rawInput.length.toLocaleString()} characters). Please keep it under ${MAX_REQUEST_CHARS.toLocaleString()} characters.`,
    });
    return;
  }

  // Stream authentic pipeline progress as each step completes on the server.
  // Privacy rule: never log rawInput.
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  try {
    const result = await runPipeline(rawInput, (step, status, summary) => {
      if (!clientClosed) {
        writeSseEvent(res, { type: 'step', step, status, summary });
      }
    });

    if (!clientClosed) {
      writeSseEvent(res, { type: 'result', result });
    }
  } catch {
    if (!clientClosed) {
      writeSseEvent(res, {
        type: 'error',
        message: 'Something went wrong while analysing your request. Please try again.',
      });
    }
  } finally {
    if (!clientClosed) {
      res.end();
    }
  }
});

app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
  if (
    typeof err === 'object' &&
    err !== null &&
    (('type' in err && (err as { type?: unknown }).type === 'entity.too.large') ||
      ('status' in err && (err as { status?: unknown }).status === 413))
  ) {
    res.status(413).json({
      error: `That request is too large. Please keep it under ${MAX_REQUEST_CHARS.toLocaleString()} characters.`,
    });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid request format. Please submit plain text.' });
    return;
  }
  next(err);
});

async function startServer(): Promise<void> {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next: express.NextFunction) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server running on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch(() => {
  process.exit(1);
});
