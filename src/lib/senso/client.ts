export interface SensoContext {
  ownerTeam: string;
  responseTemplate: string;
  escalationPath: string;
  knowledgeSnippets: string[];
}

export async function fetchSensoContext(query: string): Promise<SensoContext | null> {
  const apiKey = process.env.SENSO_API_KEY;
  const baseUrl = process.env.SENSO_BASE_URL;

  if (!apiKey || !baseUrl) {
    return null;
  }

  const res = await fetch(`${baseUrl}/api/v1/retrieve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ query, top_k: 5 }),
  });

  if (!res.ok) return null;

  const data = (await res.json()) as {
    results: { content: string; metadata?: Record<string, string> }[];
  };

  if (!data.results?.length) return null;

  const snippets = data.results.map((r) => r.content);
  const firstMeta = data.results[0].metadata ?? {};

  return {
    ownerTeam: firstMeta["owner_team"] ?? "support",
    responseTemplate: firstMeta["response_template"] ?? "",
    escalationPath: firstMeta["escalation_path"] ?? "",
    knowledgeSnippets: snippets,
  };
}
