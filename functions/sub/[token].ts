import { parse, stringify } from "yaml";

interface Env {
  MIHOMO_KV: KVNamespace;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { env, params } = context;
  const token = params.token as string;

  if (!token) {
    return new Response("Missing token", { status: 400 });
  }

  try {
    // 1. Look up profile ID from token
    const profileId = await env.MIHOMO_KV.get(`token:${token}`);
    if (!profileId) {
      return new Response("Profile not found or invalid token", { status: 404 });
    }

    // 2. Fetch profile metadata
    const profileStr = await env.MIHOMO_KV.get(`profile:${profileId}`);
    if (!profileStr) {
      return new Response("Profile configuration not found", { status: 404 });
    }

    const profile = JSON.parse(profileStr) as {
      id: string;
      name: string;
      generalFragmentId: string;
      proxyFragmentId: string;
      ruleFragmentId: string;
    };

    // 3. Initialize merged config object
    let mergedConfig: any = {};

    // 4. Merge General Fragment (Base Settings)
    if (profile.generalFragmentId) {
      const generalStr = await env.MIHOMO_KV.get(`fragment:${profile.generalFragmentId}`);
      if (generalStr) {
        const general = JSON.parse(generalStr);
        const text = general.content || "";
        try {
          const parsed = parse(text);
          if (parsed && typeof parsed === "object") {
            mergedConfig = parsed;
          }
        } catch (err: any) {
          return new Response(`Error parsing General fragment [${profile.generalFragmentId}]: ${err.message}`, { status: 500 });
        }
      }
    }

    // 5. Merge Proxy Fragment (proxies, proxy-groups, proxy-providers)
    if (profile.proxyFragmentId) {
      const proxyStr = await env.MIHOMO_KV.get(`fragment:${profile.proxyFragmentId}`);
      if (proxyStr) {
        const proxy = JSON.parse(proxyStr);
        const text = proxy.content || "";
        try {
          const parsed = parse(text);
          if (parsed && typeof parsed === "object") {
            // Concatenate proxies array
            if (Array.isArray(parsed.proxies)) {
              if (!Array.isArray(mergedConfig.proxies)) {
                mergedConfig.proxies = [];
              }
              mergedConfig.proxies = mergedConfig.proxies.concat(parsed.proxies);
            }

            // Concatenate proxy-groups array
            if (Array.isArray(parsed["proxy-groups"])) {
              if (!Array.isArray(mergedConfig["proxy-groups"])) {
                mergedConfig["proxy-groups"] = [];
              }
              mergedConfig["proxy-groups"] = mergedConfig["proxy-groups"].concat(parsed["proxy-groups"]);
            }

            // Merge proxy-providers map
            if (parsed["proxy-providers"] && typeof parsed["proxy-providers"] === "object") {
              if (!mergedConfig["proxy-providers"] || typeof mergedConfig["proxy-providers"] !== "object") {
                mergedConfig["proxy-providers"] = {};
              }
              mergedConfig["proxy-providers"] = {
                ...mergedConfig["proxy-providers"],
                ...parsed["proxy-providers"],
              };
            }
          }
        } catch (err: any) {
          return new Response(`Error parsing Proxy fragment [${profile.proxyFragmentId}]: ${err.message}`, { status: 500 });
        }
      }
    }

    // 6. Merge Rule Fragment (rules, rule-providers)
    if (profile.ruleFragmentId) {
      const ruleStr = await env.MIHOMO_KV.get(`fragment:${profile.ruleFragmentId}`);
      if (ruleStr) {
        const rule = JSON.parse(ruleStr);
        const text = rule.content || "";
        try {
          const parsed = parse(text);
          if (parsed && typeof parsed === "object") {
            // Concatenate rules array
            if (Array.isArray(parsed.rules)) {
              if (!Array.isArray(mergedConfig.rules)) {
                mergedConfig.rules = [];
              }
              mergedConfig.rules = mergedConfig.rules.concat(parsed.rules);
            }

            // Merge rule-providers map
            if (parsed["rule-providers"] && typeof parsed["rule-providers"] === "object") {
              if (!mergedConfig["rule-providers"] || typeof mergedConfig["rule-providers"] !== "object") {
                mergedConfig["rule-providers"] = {};
              }
              mergedConfig["rule-providers"] = {
                ...mergedConfig["rule-providers"],
                ...parsed["rule-providers"],
              };
            }
          }
        } catch (err: any) {
          return new Response(`Error parsing Rule fragment [${profile.ruleFragmentId}]: ${err.message}`, { status: 500 });
        }
      }
    }

    // 7. Serialize final merged object back to YAML
    const outputYaml = stringify(mergedConfig);

    // 8. Return response
    return new Response(outputYaml, {
      headers: {
        "Content-Type": "text/yaml; charset=utf-8",
        "Content-Disposition": `attachment; filename="${profile.name || "config"}.yaml"`,
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err: any) {
    return new Response(`Internal Server Error: ${err.message}`, { status: 500 });
  }
};
