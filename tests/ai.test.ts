import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { analyzeRequest } from '@/lib/ai/analyze';
import { embedding } from '@/lib/ai/embeddings';
import { analyze } from '@/lib/engine';
import { sampleRequest } from '@/lib/demo/data';
const mocks = vi.hoisted(() => ({ parse: vi.fn(), embed: vi.fn() }));
const completion = (data: unknown) => ({
  choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(data) } }],
});
vi.mock('openai', () => ({
  default: class {
    chat = { completions: { create: mocks.parse } };
    embeddings = { create: mocks.embed };
  },
}));
beforeEach(() => {
  vi.stubEnv('GROQ_API_KEY', 'test-placeholder-not-a-real-key');
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());
describe('AI boundary with mocked provider; no live credentials', () => {
  it('does not call the provider without quota authorization', async () => {
    expect((await analyzeRequest(sampleRequest, false)).source).toBe('deterministic');
    expect(mocks.parse).not.toHaveBeenCalled();
  });
  it('accepts complete structured output and separates untrusted user text', async () => {
    mocks.parse.mockResolvedValue(completion({ requirements: analyze(sampleRequest) }));
    const r = await analyzeRequest(sampleRequest, true);
    expect(r.source).toBe('groq');
    const input = mocks.parse.mock.calls[0][0].messages;
    expect(input[1]).toEqual({ role: 'user', content: sampleRequest });
    expect(input[0].content).toContain('untrusted project data');
  });
  it('falls back on provider errors', async () => {
    mocks.parse.mockRejectedValue(new Error('Provider offline'));
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
  });
  it('rejects malformed or incomplete model output', async () => {
    mocks.parse.mockResolvedValue(completion({ requirements: [] }));
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
  });
  it('rejects duplicate model identifiers', async () => {
    const requirements = analyze(sampleRequest).map((r) => ({ ...r, id: 'duplicate' }));
    mocks.parse.mockResolvedValue(completion({ requirements }));
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
  });
  it('rejects invented source references and leaves suggestions unresolved', async () => {
    const requirements = analyze(sampleRequest);
    mocks.parse.mockResolvedValue(
      completion({
        requirements: requirements.map((r, i) =>
          i === 0 ? { ...r, sourceText: 'An invented client quote' } : r,
        ),
      }),
    );
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
    mocks.parse.mockResolvedValue(
      completion({
        requirements: requirements.map((r, i) =>
          i === 0 ? { ...r, sourceText: '', issue: 'suggestion', resolved: true } : r,
        ),
      }),
    );
    const result = await analyzeRequest(sampleRequest, true);
    expect(result.source).toBe('groq');
    expect(result.requirements[0].resolved).toBe(false);
  });
  it('never invokes an embedding provider', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'unused-old-key');
    expect(await embedding('portfolio example')).toBeNull();
    expect(mocks.embed).not.toHaveBeenCalled();
    expect(mocks.parse).not.toHaveBeenCalled();
  });
  it('does not fall back to an old OpenAI key when the Groq key is missing', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    vi.stubEnv('OPENAI_API_KEY', 'unused-old-key');
    expect((await analyzeRequest(sampleRequest, true)).reason).toBe('missing_key');
    expect(mocks.parse).not.toHaveBeenCalled();
  });
  it.each([
    [{ status: 401 }, 'invalid_key'],
    [{ status: 403 }, 'invalid_key'],
    [{ status: 400 }, 'unsupported_configuration'],
    [{ status: 404 }, 'unsupported_configuration'],
    [{ status: 422 }, 'unsupported_configuration'],
    [{ status: 413 }, 'token_limit'],
    [{ code: 'context_length_exceeded' }, 'token_limit'],
    [{ status: 400, code: 'json_validate_failed' }, 'invalid_response'],
    [{ name: 'APIConnectionTimeoutError' }, 'timeout'],
    [{ name: 'APIConnectionError' }, 'network'],
    [{ status: 503 }, 'provider_error'],
  ])('safely classifies provider failure %j', async (error, reason) => {
    mocks.parse.mockRejectedValue(error);
    expect(await analyzeRequest(sampleRequest, true)).toMatchObject({ source: 'fallback', reason });
    expect(mocks.parse).toHaveBeenCalledTimes(1);
  });
  it.each([
    { choices: [{ finish_reason: 'length', message: { content: '{}' } }] },
    { choices: [{ finish_reason: 'stop', message: { content: '{not JSON' } }] },
    { choices: [{ finish_reason: 'stop', message: { refusal: 'Declined', content: '{}' } }] },
    { choices: [] },
    { choices: [{ finish_reason: 'stop' }] },
  ])('handles truncation, malformed JSON and refusals', async (response) => {
    mocks.parse.mockResolvedValue(response);
    const result = await analyzeRequest(sampleRequest, true);
    expect(result.source).toBe('fallback');
    expect(result.reason).toBe(
      response.choices[0]?.finish_reason === 'length' ? 'token_limit' : 'invalid_response',
    );
  });
  it('honors Retry-After without automatic requests during cooldown', async () => {
    vi.useFakeTimers();
    try {
      mocks.parse.mockRejectedValue({ status: 429, headers: new Headers({ 'retry-after': '20' }) });
      expect(await analyzeRequest(sampleRequest, true)).toMatchObject({
        reason: 'rate_limit',
        retryAfter: 20,
      });
      expect(await analyzeRequest(sampleRequest, true)).toMatchObject({ reason: 'rate_limit' });
      expect(mocks.parse).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(21000);
      mocks.parse.mockResolvedValue(completion({ requirements: analyze(sampleRequest) }));
      expect((await analyzeRequest(sampleRequest, true)).source).toBe('groq');
    } finally {
      vi.useRealTimers();
    }
  });
});
