// Embeddings are disabled for every provider. Existing screens use deterministic matching.
export function useSemanticMatches(
  _projectId: string | undefined,
  _enabled: boolean,
): Record<string, number> {
  void _projectId;
  void _enabled;
  return {};
}
