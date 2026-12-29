/**
 * Shared server-side Gemini client.
 *
 * What goes in: process.env.GEMINI_API_KEY (read only on the server).
 * What comes out: A configured GoogleGenAI instance, or null when no key is set.
 * Why it exists: Keeps API key handling in one server-only place and never exposes it to the browser.
 */

import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }

  if (cachedClient && cachedKey === apiKey) {
    return cachedClient;
  }

  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  return cachedClient;
}
