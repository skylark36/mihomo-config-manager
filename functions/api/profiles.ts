interface Env {
  MIHOMO_KV: KVNamespace;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // GET /api/profiles
  if (request.method === "GET") {
    try {
      const list = await env.MIHOMO_KV.list({ prefix: "profile:" });
      const profiles = [];

      for (const key of list.keys) {
        const value = await env.MIHOMO_KV.get(key.name);
        if (value) {
          profiles.push(JSON.parse(value));
        }
      }

      return new Response(JSON.stringify(profiles), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to list profiles" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // POST or PUT /api/profiles
  if (request.method === "POST" || request.method === "PUT") {
    try {
      const body = await request.json() as {
        id: string;
        name: string;
        generalFragmentId: string;
        proxyFragmentId: string;
        ruleFragmentId: string;
        token: string;
      };

      const { id, name, generalFragmentId, proxyFragmentId, ruleFragmentId, token } = body;

      if (!id || !name || !token) {
        return new Response(JSON.stringify({ error: "Missing required fields: id, name, token" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Check if profile exists to clean up any old token mapping if the token was changed
      const oldProfileStr = await env.MIHOMO_KV.get(`profile:${id}`);
      if (oldProfileStr) {
        const oldProfile = JSON.parse(oldProfileStr);
        if (oldProfile.token !== token) {
          await env.MIHOMO_KV.delete(`token:${oldProfile.token}`);
        }
      }

      // Store updated profile metadata
      const profile = {
        id,
        name,
        generalFragmentId,
        proxyFragmentId: proxyFragmentId || "",
        ruleFragmentId: ruleFragmentId || "",
        token,
      };

      await env.MIHOMO_KV.put(`profile:${id}`, JSON.stringify(profile));

      // Store token-to-profile-id mapping
      await env.MIHOMO_KV.put(`token:${token}`, id);

      return new Response(JSON.stringify({ success: true, profile }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to save profile" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // DELETE /api/profiles
  if (request.method === "DELETE") {
    try {
      const id = url.searchParams.get("id");
      if (!id) {
        return new Response(JSON.stringify({ error: "Missing id query parameter" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Fetch the profile to delete its associated token lookup
      const profileStr = await env.MIHOMO_KV.get(`profile:${id}`);
      if (profileStr) {
        const profile = JSON.parse(profileStr);
        await env.MIHOMO_KV.delete(`token:${profile.token}`);
      }

      // Delete the profile entry
      await env.MIHOMO_KV.delete(`profile:${id}`);

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Failed to delete profile" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  return new Response("Method Not Allowed", { status: 405 });
};
