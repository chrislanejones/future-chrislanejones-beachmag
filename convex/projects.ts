// convex/projects.ts
import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import schema, { projectCategory } from "./schema";

import { requireAdmin as requireAuth } from "./authz";
import { byAllOrder, byCategoryOrder, byHomeOrder } from "./projectOrder";

export const getAll = query({
  args: {},
  returns: v.array(schema.doc("projects")),
  handler: async (ctx) => {
    return ctx.db.query("projects").order("desc").collect();
  },
});

export const getFeatured = query({
  args: {},
  returns: v.array(schema.doc("projects")),
  handler: async (ctx) => {
    const items = await ctx.db
      .query("projects")
      .withIndex("by_featured", (q) => q.eq("featured", true))
      .collect();
    return items.sort(byHomeOrder);
  },
});

export const getByCategory = query({
  args: { category: projectCategory },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("projects")
      .withIndex("by_category", (q) => q.eq("category", args.category))
      .collect();
    return items.sort(byCategoryOrder);
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    category: projectCategory,
    features: v.optional(v.array(v.string())),
    image: v.optional(v.string()),
    githubUrl: v.optional(v.string()),
    codebergUrl: v.optional(v.string()),
    vercelUrl: v.optional(v.string()),
    customUrl: v.optional(v.string()),
    featured: v.boolean(),
    order: v.optional(v.number()),
    allOrder: v.optional(v.number()),
    homeOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);
    return ctx.db.insert("projects", {
      ...args,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

const CLEARABLE = new Set(["image", "githubUrl", "codebergUrl", "vercelUrl", "customUrl"]);

export const update = mutation({
  args: {
    id: v.id("projects"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(projectCategory),
    features: v.optional(v.array(v.string())),
    image: v.optional(v.string()),
    githubUrl: v.optional(v.string()),
    codebergUrl: v.optional(v.string()),
    vercelUrl: v.optional(v.string()),
    customUrl: v.optional(v.string()),
    featured: v.optional(v.boolean()),
    // null removes the number, which puts the project last.
    order: v.optional(v.union(v.number(), v.null())),
    allOrder: v.optional(v.union(v.number(), v.null())),
    homeOrder: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, { id, ...updateData }) => {
    await requireAuth(ctx);
    // An empty link or image from the admin form means "remove it". Patching a
    // field to undefined deletes it; an omitted field would leave the old value.
    const cleared = Object.fromEntries(
      Object.entries(updateData).map(([key, value]) => [
        key,
        value === null || (CLEARABLE.has(key) && value === "") ? undefined : value,
      ]),
    );
    await ctx.db.patch(id, {
      ...cleared,
      updatedAt: Date.now(),
    });
  },
});

export const deleteProject = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);
    await ctx.db.delete(args.id);
  },
});

export const toggleFeatured = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);
    const project = await ctx.db.get(args.id);
    if (!project) throw new Error("Project not found");
    await ctx.db.patch(args.id, {
      featured: !project.featured,
      updatedAt: Date.now(),
    });
    return { featured: !project.featured };
  },
});

// Swap two featured projects on the homepage. Renumbers the whole featured list
// 1, 2, 3..., so projects with a missing or repeated number still move.
export const swapFeaturedOrder = mutation({
  args: { idA: v.id("projects"), idB: v.id("projects") },
  handler: async (ctx, { idA, idB }) => {
    await requireAuth(ctx);
    const list = await ctx.db
      .query("projects")
      .withIndex("by_featured", (q) => q.eq("featured", true))
      .collect();
    list.sort(byHomeOrder);
    const a = list.findIndex((p) => p._id === idA);
    const b = list.findIndex((p) => p._id === idB);
    if (a < 0 || b < 0) throw new Error("Project not found");
    [list[a], list[b]] = [list[b], list[a]];
    const now = Date.now();
    for (const [index, project] of list.entries()) {
      if (project.homeOrder === index + 1) continue;
      await ctx.db.patch(project._id, { homeOrder: index + 1, updatedAt: now });
    }
  },
});

// One-time: the order Chris asked for on 12-28-2026. Delete once it has run on
// production. It keeps the homepage and "App projects" as they are, and any
// project not named here goes after the named ones.
//   npx convex run projects:applyOrder20261228 '{"dryRun": true}'
const NAMED = {
  imageHorse: { category: "app", title: /image horse|multi image annotator|image editor & optimizer/i },
  imageHorseSite: { category: "website", title: /image horse/i },
  vita: { category: "website", title: /\bvita\b/i },
  pga: { category: "app", title: /\bpga\b/i },
  music: { category: "app", title: /bckgrnd/i },
  alembic: { category: "website", title: /alembic/i },
  wheelock: { category: "website", title: /wheelock/i },
  jobs: { category: "website", title: /job listing/i },
} as const;
const ALL_WORK = ["imageHorse", "imageHorseSite", "vita", "pga", "music", "alembic", "wheelock", "jobs"] as const;
const WEBSITES = ["imageHorseSite", "alembic", "vita", "wheelock", "jobs"] as const;

export const applyOrder20261228 = internalMutation({
  args: { dryRun: v.boolean() },
  returns: v.object({
    dryRun: v.boolean(),
    home: v.array(v.string()),
    allWork: v.array(v.string()),
    websites: v.array(v.string()),
  }),
  handler: async (ctx, { dryRun }) => {
    const rows = await ctx.db.query("projects").collect();
    const find = (key: keyof typeof NAMED) => {
      const { category, title } = NAMED[key];
      const hits = rows.filter((row) => row.category === category && title.test(row.title));
      if (hits.length !== 1) throw new Error(`Expected one project for "${key}", found ${hits.length}`);
      return hits[0];
    };
    const namedFirst = (keys: readonly (keyof typeof NAMED)[], pool: Doc<"projects">[]) => {
      const named = keys.map(find);
      return [...named, ...pool.filter((row) => !named.includes(row))];
    };

    const home = rows.filter((row) => row.featured).sort(byHomeOrder);
    const allWork = namedFirst(ALL_WORK, [...rows].sort(byAllOrder));
    const websites = namedFirst(WEBSITES, rows.filter((row) => row.category === "website").sort(byCategoryOrder));

    if (!dryRun) {
      const updatedAt = Date.now();
      for (const [i, row] of home.entries()) await ctx.db.patch(row._id, { homeOrder: i + 1, updatedAt });
      for (const [i, row] of allWork.entries()) await ctx.db.patch(row._id, { allOrder: i + 1, updatedAt });
      for (const [i, row] of websites.entries()) await ctx.db.patch(row._id, { order: i + 1, updatedAt });
    }
    const titles = (list: Doc<"projects">[]) => list.map((row) => row.title);
    return { dryRun, home: titles(home), allWork: titles(allWork), websites: titles(websites) };
  },
});

export const seedProjects = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAuth(ctx);

    // Check per category so existing app projects don't block website seeding
    const existingApps = await ctx.db
      .query("projects")
      .withIndex("by_category", (q) => q.eq("category", "app"))
      .collect();
    const existingWebsites = await ctx.db
      .query("projects")
      .withIndex("by_category", (q) => q.eq("category", "website"))
      .collect();

    const now = Date.now();
    const projects = [
      // ── App projects ──────────────────────────────────────────────
      {
        title: "Image Horse",
        description:
          "Next.js + TanStack app for cropping, painting, blur tools, and batch processing. Optimized for performance with Tailwind and Plotly for data visualization.",
        category: "app" as const,
        features: [
          "Offline-friendly and keyboard-navigable",
          "Undo/redo, rotation/flip, pagination",
          "Bulk crop mirroring across selected images",
          "Performance optimized with Web Workers",
          "Real-time image processing pipeline",
        ],
        image: "/projects/Image-Horse-App.webp",
        githubUrl:
          "https://github.com/chrislanejones/multi-image-compress-and-edit",
        vercelUrl: "https://edit.imagehorse.app/",
        featured: true,
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Go Web Crawler",
        description:
          "This Go-based web crawler automatically scans multiple websites—recursively and intelligently—for specified links or text across HTML, PDF, and DOCX content, while detecting connectivity issues, network errors, and anti-bot protections.",
        category: "app" as const,
        features: [
          "Built in Go (Golang) for high concurrency and efficient network operations",
          "Integrates PDF and DOCX parsing through external libraries (pdfcpu and gooxml)",
          "Features bot protection detection for systems like Cloudflare, Incapsula, and Sucuri",
          "Provides real-time progress tracking and detailed error categorization",
          "Supports multi-target, multi-site scanning with summarized CSV reporting per job",
        ],
        image: "/projects/Web-Crawler-Golang-App.webp",
        githubUrl: "https://github.com/chrislanejones/webcrawler-go",
        featured: true,
        order: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Vim/Neovim Shortcut Finder",
        description:
          "Interactive app to discover and master Vim/Neovim shortcuts via intuitive search and contextual learning.",
        category: "app" as const,
        features: [
          "Interactive shortcut search and filtering",
          "Context-aware command suggestions",
          "Custom shortcut collection builder",
          "Practice mode with typing challenges",
          "Plugin compatibility checker",
        ],
        image: "/projects/MPC-Vim-Filter-Tool.webp",
        githubUrl: "https://github.com/chrislanejones/MPC-Vim-filter-tool",
        vercelUrl: "https://mpc-vim-filter-tool.vercel.app/",
        featured: true,
        order: 3,
        createdAt: now,
        updatedAt: now,
      },
      // ── Website / client projects ─────────────────────────────────
      {
        title: "Alembic - AI Marketing Analytics Platform",
        description:
          "Enterprise-grade marketing intelligence platform that uses advanced causality models and AI to provide predictive insights and measure marketing ROI across all channels.",
        category: "website" as const,
        features: [
          "Next.js 14 with App Router and server-side rendering",
          "Sanity CMS integration for dynamic content management",
          "Tailwind CSS for responsive enterprise UI/UX",
          "TypeScript for type-safe development",
          "Optimized image delivery and performance",
        ],
        image: "/projects/Get-Alembic-Website.webp",
        customUrl: "https://getalembic.com/",
        featured: false,
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Job Listing Plugin for WordPress with Elementor Theme",
        description:
          "A comprehensive WordPress plugin that integrates with the Ashby job board API to display current job listings on your website using Elementor.",
        category: "website" as const,
        features: [
          "Scheduled API data fetching at customizable times",
          "Database storage for improved performance",
          "Elementor widget for easy display",
          "Responsive card-based UI with customizable styling",
          "Admin interface for setup and management",
        ],
        image: "/projects/Job-Listing-WordPress-Plugin.webp",
        githubUrl: "https://github.com/chrislanejones/job-listing-plugin",
        featured: false,
        order: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Image Horse - Marketing Website",
        description:
          "Marketing site for Image Horse, a photo editor that runs in your browser. Five prerendered pages cover features, pricing, architecture and a dated release log.",
        category: "website" as const,
        features: [
          "React 19, Vite and React Router, prerendered to static HTML per route",
          "One route table drives the nav, sitemap, canonical tags and JSON-LD",
          "Trail Log and features list generated from git history and the docs",
          "⌘K command palette that searches every page and feature",
          "Vercel config with a www redirect, real 404s and immutable asset caching",
        ],
        image: "/projects/Image-Horse-Marketing-Website.webp",
        customUrl: "https://imagehorse.app/",
        featured: false,
        order: 3,
        createdAt: now,
        updatedAt: now,
      },
      {
        title: "Wheelock Communities - Real Estate Development",
        description:
          "Corporate website for Wheelock Communities, showcasing master-planned communities, luxury condominiums, and resort development projects across the United States.",
        category: "website" as const,
        features: [
          "WordPress with custom theme development",
          "Advanced Custom Fields for flexible content management",
          "Responsive design with mobile-first approach",
          "Project portfolio with filterable gallery",
          "Optimized image delivery and lazy loading",
        ],
        image: "/projects/Wheelock-Communities.webp",
        customUrl: "https://wheel.chrislanejones.com/",
        featured: false,
        order: 4,
        createdAt: now,
        updatedAt: now,
      },
    ];

    let inserted = 0;

    // Only seed each category if that category is completely empty
    if (existingApps.length === 0) {
      for (const project of projects.filter((p) => p.category === "app")) {
        await ctx.db.insert("projects", project);
        inserted++;
      }
    }
    if (existingWebsites.length === 0) {
      for (const project of projects.filter((p) => p.category === "website")) {
        await ctx.db.insert("projects", project);
        inserted++;
      }
    }

    return {
      message:
        inserted > 0
          ? `Inserted ${inserted} project(s)`
          : "Projects already seeded for all categories",
      inserted,
      existingApps: existingApps.length,
      existingWebsites: existingWebsites.length,
    };
  },
});
