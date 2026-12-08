import OpenAI from 'openai';
export async function embedding(text: string): Promise<number[] | null> {
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const client = new OpenAI({ timeout: 15000, maxRetries: 0 });
    const r = await client.embeddings.create({
      model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
      input: text.slice(0, 12000),
      dimensions: 1536,
    });
    const vector = r.data[0]?.embedding;
    return vector?.length === 1536 && vector.every(Number.isFinite) ? vector : null;
  } catch {
    return null;
  }
}
