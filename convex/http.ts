import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api, internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/seo",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url);
    const path = url.searchParams.get("path") || "/";

    const seoData = await ctx.runQuery(api.seo.getSEOByPath, { path });

    return new Response(JSON.stringify(seoData), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }),
});

http.route({
  path: "/sitemap-data",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const [blogPosts, projects] = await Promise.all([
      ctx.runQuery(api.blogPosts.getAllPosts),
      ctx.runQuery(api.projects.getAll),
    ]);

    return new Response(JSON.stringify({ blogPosts, projects }), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }),
});

http.route({
  path: "/redirects",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const redirects = await ctx.runQuery(api.redirects.getActive);
    return new Response(JSON.stringify(redirects), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }),
});

// The Christmas card asks who its link is for: /christmas?code=7f3a9c2e.
// { card: null } means there is no such link. A Happy Holidays card adds kind: "holidays".
http.route({
  path: "/christmas",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const code = new URL(request.url).searchParams.get("code") ?? "";
    const card = await ctx.runQuery(internal.christmasCards.byCode, { code });
    return new Response(JSON.stringify({ card }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }),
});

// And says when it has been opened. The answer is the same for any code, so it gives nothing away.
http.route({
  path: "/christmas/opened",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const code = new URL(request.url).searchParams.get("code") ?? "";
    await ctx.runMutation(internal.christmasCards.markOpened, { code });
    return new Response(null, {
      status: 204,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }),
});

export default http;
