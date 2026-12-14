import { afterEach, expect, it, vi } from 'vitest';
import { analyzeRequest } from '@/lib/ai/analyze';
import { analyze } from '@/lib/engine';
import { sampleRequest } from '@/lib/demo/data';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it('uses the real compatible SDK to serialize a strict Groq Chat Completions request', async () => {
  vi.stubEnv('GROQ_API_KEY', 'groq-test-placeholder');
  vi.stubEnv('GROQ_MODEL', '');
  vi.stubEnv('OPENAI_API_KEY', 'must-never-be-used');
  const fetcher = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        id: 'test-completion',
        object: 'chat.completion',
        model: 'openai/gpt-oss-120b',
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: JSON.stringify({ requirements: analyze(sampleRequest) }),
            },
          },
        ],
      }),
      { headers: { 'content-type': 'application/json' } },
    ),
  );
  vi.stubGlobal('fetch', fetcher);
  expect((await analyzeRequest(sampleRequest, true)).source).toBe('groq');
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [url, init] = fetcher.mock.calls[0];
  expect(String(url)).toBe('https://api.groq.com/openai/v1/chat/completions');
  expect(new Headers(init.headers).get('authorization')).toBe('Bearer groq-test-placeholder');
  const body = JSON.parse(init.body);
  expect(body.model).toBe('openai/gpt-oss-120b');
  expect(body.max_completion_tokens).toBe(4096);
  expect(body.response_format).toMatchObject({
    type: 'json_schema',
    json_schema: { strict: true, name: 'requirements' },
  });
  const item = body.response_format.json_schema.schema.properties.requirements.items;
  expect(item.additionalProperties).toBe(false);
  expect(item.required.sort()).toEqual(
    ['id', 'category', 'text', 'resolved', 'answer', 'priority', 'sourceText', 'issue'].sort(),
  );
  expect(body.messages[1]).toEqual({ role: 'user', content: sampleRequest });
  for (const unsupported of [
    'max_output_tokens',
    'input',
    'text',
    'logprobs',
    'logit_bias',
    'metadata',
  ])
    expect(body).not.toHaveProperty(unsupported);
});
