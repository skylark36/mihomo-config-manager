interface Env {
  MIHOMO_KV: KVNamespace;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // GET /api/snippets - list all snippets
  if (request.method === "GET") {
    try {
      const list = await env.MIHOMO_KV.list({ prefix: "snippet:" });
      const snippets = [];

      for (const key of list.keys) {
        const value = await env.MIHOMO_KV.get(key.name);
        if (value) {
          snippets.push(JSON.parse(value));
        }
      }

      return new Response(JSON.stringify(snippets), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to list snippets" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // POST /api/snippets (Create or Update)
  if (request.method === "POST" || request.method === "PUT") {
    try {
      const body = await request.json() as { id: string; name: string; content: string };
      const { id, name, content } = body;

      // Snippets are plain text; no YAML validation required.
      if (!id || !name || content === undefined) {
        return new Response(JSON.stringify({ error: "Missing required fields: id, name, content" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      const snippet = {
        id,
        name,
        content,
        lastModified: new Date().toISOString(),
      };

      // Store snippet (plain text content) in KV
      await env.MIHOMO_KV.put(`snippet:${id}`, JSON.stringify(snippet));

      return new Response(JSON.stringify({ success: true, metadata: snippet }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to save snippet" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // DELETE /api/snippets?id=<id>
  if (request.method === "DELETE") {
    try {
      const id = url.searchParams.get("id");
      if (!id) {
        return new Response(JSON.stringify({ error: "Missing id query parameter" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      await env.MIHOMO_KV.delete(`snippet:${id}`);

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to delete snippet" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  return new Response("Method Not Allowed", { status: 405 });
};
