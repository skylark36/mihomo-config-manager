import { parse } from "yaml";

interface Env {
  MIHOMO_KV: KVNamespace;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // GET /api/fragments
  if (request.method === "GET") {
    try {
      const list = await env.MIHOMO_KV.list({ prefix: "fragment:" });
      const fragments = [];

      for (const key of list.keys) {
        const value = await env.MIHOMO_KV.get(key.name);
        if (value) {
          fragments.push(JSON.parse(value));
        }
      }

      return new Response(JSON.stringify(fragments), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to list fragments" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // POST /api/fragments (Create or Update)
  if (request.method === "POST" || request.method === "PUT") {
    try {
      const body = await request.json() as { id: string; name: string; type: "general" | "proxy" | "rule"; content: string };
      const { id, name, type, content } = body;

      if (!id || !name || !type || content === undefined) {
        return new Response(JSON.stringify({ error: "Missing required fields: id, name, type, content" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (type !== "general" && type !== "proxy" && type !== "rule") {
        return new Response(JSON.stringify({ error: "Invalid type. Must be general, proxy, or rule" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Validate that content is valid YAML
      try {
        parse(content);
      } catch (yamlErr: any) {
        return new Response(JSON.stringify({ error: `Invalid YAML content: ${yamlErr.message}` }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      const fragment = {
        id,
        name,
        type,
        content,
        lastModified: new Date().toISOString(),
      };

      // Store fragment (including YAML content) in KV
      await env.MIHOMO_KV.put(`fragment:${id}`, JSON.stringify(fragment));

      return new Response(JSON.stringify({ success: true, metadata: fragment }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to save fragment" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // DELETE /api/fragments
  if (request.method === "DELETE") {
    try {
      const id = url.searchParams.get("id");
      if (!id) {
        return new Response(JSON.stringify({ error: "Missing id query parameter" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Delete fragment from KV
      await env.MIHOMO_KV.delete(`fragment:${id}`);

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to delete fragment" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  return new Response("Method Not Allowed", { status: 405 });
};
