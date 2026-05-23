const NIMBLE_API_URL = "https://api.webit.live/api/v1/realtime/web";

export interface NimbleRequest {
  url: string;
  render?: boolean;
  country?: string;
  locale?: string;
}

export interface NimbleResponse {
  status: string;
  html_content?: string;
  url?: string;
  status_code?: number;
}

export async function nimbleFetch(req: NimbleRequest): Promise<NimbleResponse> {
  const apiKey = process.env.NIMBLE_API_KEY;
  if (!apiKey) throw new Error("NIMBLE_API_KEY not configured");

  const body = {
    url: req.url,
    render: req.render ?? true,
    country: req.country ?? "US",
    locale: req.locale ?? "en",
  };

  const res = await fetch(NIMBLE_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Nimble API error ${res.status}: ${text}`);
  }

  const data = await res.json();

  if (data.status === "failed") {
    throw new Error(`Nimble request failed: ${data.msg || "unknown error"}`);
  }

  return {
    status: data.status,
    html_content: data.html_content || data.data?.html || data.data?.markdown,
    url: data.url,
    status_code: data.status_code,
  };
}
