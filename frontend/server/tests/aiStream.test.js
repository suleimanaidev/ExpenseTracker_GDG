import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateAIChatStream } from '../services/aiService.js';

// Gemini separates SSE frames with CRLF, which is exactly what bit the first
// streaming implementation: a parser looking for LF-only blank lines never saw
// a frame and answered "could not understand".
const enc = new TextEncoder();
const sseBody = (frames) =>
  new ReadableStream({
    start(controller) {
      for (const frame of frames) controller.enqueue(enc.encode(frame));
      controller.close();
    },
  });

const textFrame = (text) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })}\r\n\r\n`;

const callFrame = (name, args) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ functionCall: { name, args } }] } }] })}\r\n\r\n`;

const jsonResponse = (text) => ({
  ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('gemini chat streaming', () => {
  it('parses CRLF-separated frames into deltas and a final answer', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        body: sseBody([
          textFrame('Is mahine '),
          textFrame('aapne PKR 570 '),
          textFrame('kharch kiye.'),
        ]),
      }))
    );

    const deltas = [];
    const result = await generateAIChatStream(
      { question: 'kharch batao', history: [], systemInstruction: 's' },
      (delta) => deltas.push(delta)
    );

    expect(deltas).toEqual(['Is mahine ', 'aapne PKR 570 ', 'kharch kiye.']);
    expect(result.answers).toBe('Is mahine aapne PKR 570 kharch kiye.');
    expect(result.toolCall).toBeNull();
  });

  it('surfaces a tool call streamed as a functionCall part', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        body: sseBody([callFrame('get_spending_summary', {})]),
      }))
    );

    const result = await generateAIChatStream({
      question: 'total kharch',
      history: [],
      systemInstruction: 's',
    });

    expect(result.toolCall).toMatchObject({ name: 'get_spending_summary' });
  });

  it('falls back to the JSON call when the stream stays silent', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, body: sseBody([]) })
      .mockResolvedValueOnce(jsonResponse('Fallback jawab'));

    vi.stubGlobal('fetch', fetchMock);

    const result = await generateAIChatStream({
      question: 'kharch batao',
      history: [],
      systemInstruction: 's',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.answers).toBe('Fallback jawab');
  });
});
