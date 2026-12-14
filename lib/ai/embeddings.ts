// Compatibility shim for the preserved cloud implementation. Matching is deterministic.
// Never issue embedding requests to Groq, OpenAI or another service.
export async function embedding(_text: string): Promise<number[] | null> {
  void _text; // Retain the old call signature without invoking a provider.
  return null;
}
