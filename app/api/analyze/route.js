export async function POST(request) {
  const { url, pastedContent } = await request.json();

  let pageTitle = url || "Your Project";
  let contentToAnalyze = "";

  if (pastedContent) {
    contentToAnalyze = pastedContent;
    pageTitle = "Project Description";
  } else if (url) {
    const proxies = [
      `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
      `https://corsproxy.io/?${encodeURIComponent(url)}`,
    ];

    let html = null;
    for (const proxy of proxies) {
      try {
        const res = await fetch(proxy, { signal: AbortSignal.timeout(8000) });
        if (proxy.includes("allorigins")) {
          const data = await res.json();
          html = data.contents;
        } else {
          html = await res.text();
        }
        if (html && html.length > 200) break;
      } catch (e) { continue; }
    }

    if (!html) {
      return Response.json({ error: "proxy_failed", pageTitle });
    }

    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/is);
    pageTitle = titleMatch ? titleMatch[1].trim() : url;

    contentToAnalyze = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .substring(0, 8000);
  }

  const apiRes = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: `You analyze webpages or project descriptions to help a non-technical person understand what they're looking at.

Identify 6-8 key sections and write SHORT friendly explanations (1-2 sentences max) for each.

Respond ONLY with a valid JSON array. No markdown, no backticks, no preamble.

[
  {
    "id": "unique_id",
    "label": "Short 2-3 word label",
    "explanation": "1-2 sentence plain english explanation",
    "position": { "top": "10%", "left": "50%" }
  }
]

Spread positions across the page nicely (top 5% to 90%, left 10% to 90%).
Make explanations warm and simple — like explaining to a smart friend who does not code.`,
      messages: [{ role: "user", content: `Analyze this (URL: ${url || "N/A"}):\n\n${contentToAnalyze}` }]
    })
  });

  const apiData = await apiRes.json();
  const text = apiData.content?.[0]?.text || "[]";

  try {
    const annotations = JSON.parse(text.replace(/```json|```/g, "").trim());
    return Response.json({ annotations, pageTitle });
  } catch {
    return Response.json({ error: "parse_failed", pageTitle });
  }
}
