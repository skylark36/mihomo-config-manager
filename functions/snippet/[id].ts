interface Env {
  MIHOMO_KV: KVNamespace;
}

// Public, token-less download link for a snippet (mirrors the Profiles
// /sub/<token> public-link model). Serves the snippet's plain-text content
// as a downloadable .txt file.
export const onRequest: PagesFunction<Env> = async (context) => {
  const { env, params } = context;
  const id = params.id as string;

  if (!id) {
    return new Response("Missing snippet id", { status: 400 });
  }

  try {
    const raw = await env.MIHOMO_KV.get(`snippet:${id}`);
    if (!raw) {
      return new Response("Snippet not found", { status: 404 });
    }

    const snippet = JSON.parse(raw) as { name: string; content: string };
    const filename = `${(snippet.name || id).replace(/[^\w.-]+/g, "_")}.txt`;

    return new Response(snippet.content || "", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err: any) {
    return new Response(`Internal Server Error: ${err.message}`, { status: 500 });
  }
};
