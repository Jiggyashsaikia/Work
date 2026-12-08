import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { analyzeRequest } from '@/lib/ai/analyze';
import { embedding } from '@/lib/ai/embeddings';
import { analyze } from '@/lib/engine';
import { sampleRequest } from '@/lib/demo/data';
const mocks = vi.hoisted(() => ({ parse: vi.fn(), embed: vi.fn() }));
vi.mock('openai', () => ({
  default: class {
    responses = { parse: mocks.parse };
    embeddings = { create: mocks.embed };
  },
}));
beforeEach(() => {
  vi.stubEnv('OPENAI_API_KEY', 'test-placeholder-not-a-real-key');
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());
describe('AI boundary with mocked provider; no live credentials', () => {
  it('does not call a paid provider without quota authorization', async () => {
    expect((await analyzeRequest(sampleRequest, false)).source).toBe('deterministic');
    expect(mocks.parse).not.toHaveBeenCalled();
  });
  it('accepts complete structured output and separates untrusted user text', async () => {
    mocks.parse.mockResolvedValue({ output_parsed: { requirements: analyze(sampleRequest) } });
    const r = await analyzeRequest(sampleRequest, true);
    expect(r.source).toBe('openai');
    const input = mocks.parse.mock.calls[0][0].input;
    expect(input[1]).toEqual({ role: 'user', content: sampleRequest });
    expect(input[0].content).toContain('untrusted project data');
  });
  it('falls back on provider errors', async () => {
    mocks.parse.mockRejectedValue(new Error('Provider offline'));
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
  });
  it('rejects malformed or incomplete model output', async () => {
    mocks.parse.mockResolvedValue({ output_parsed: { requirements: [] } });
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
  });
  it('rejects duplicate model identifiers', async () => {
    const requirements = analyze(sampleRequest).map((r) => ({ ...r, id: 'duplicate' }));
    mocks.parse.mockResolvedValue({ output_parsed: { requirements } });
    expect((await analyzeRequest(sampleRequest, true)).source).toBe('fallback');
  });
  it('requests fixed-dimension embeddings and falls back safely', async () => {
    const vector = Array.from({ length: 1536 }, () => 0.1);
    mocks.embed.mockResolvedValue({ data: [{ embedding: vector }] });
    expect(await embedding('portfolio example')).toEqual(vector);
    expect(mocks.embed.mock.calls[0][0].dimensions).toBe(1536);
    mocks.embed.mockResolvedValue({ data: [{ embedding: [0.1, 0.2] }] });
    expect(await embedding('malformed')).toBeNull();
    mocks.embed.mockRejectedValue(new Error('Offline'));
    expect(await embedding('portfolio')).toBeNull();
  });
});
