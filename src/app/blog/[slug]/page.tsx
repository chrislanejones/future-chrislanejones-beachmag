// src/app/blog/[slug]/page.tsx
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import BlogPostPage from "./BlogPostPage";
import { CoastalPageShell } from "@/components/coastal/page-shell";
import { ContentBoundary } from "@/components/coastal/live-content";
import { jsonLd as toJsonLd } from "@/lib/structured-data";
import { metaDescription } from "@/lib/seo";
import { postImage, postTitle } from "@/lib/blog-seo";
import { renderPostHtml, withSectionIds } from "@/lib/blog-content";
import { SITE_URL } from "@/lib/structured-data";
import { rethrowUnlessBuilding } from "@/lib/isr-fallback";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export const revalidate = 86400; // once a day; admin saves refresh it at once (api/revalidate)

// Prerender every known post at build time; new ones still render on
// demand (dynamicParams defaults to true) and then cache via ISR.
export async function generateStaticParams() {
  const posts = await convex.query(api.blogPosts.getAllPosts, {}).catch(() => []);
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = await convex.query(api.blogPosts.getPostBySlug, { slug });
    if (!post) return {};
    const canonical = `${SITE_URL}/blog/${slug}`;
    const images = [{ url: postImage(post), alt: post.title }];
    const description = metaDescription(post.excerpt);
    return {
      title: postTitle(post.title),
      description,
      alternates: { canonical },
      openGraph: {
        title: post.title,
        description,
        url: canonical,
        type: "article",
        publishedTime: new Date(post.createdAt).toISOString(),
        modifiedTime: new Date(post.updatedAt).toISOString(),
        authors: ["Chris Lane Jones"],
        ...(post.tags && { tags: post.tags }),
        images,
      },
      twitter: {
        card: "summary_large_image",
        site: "@cljwebdev",
        creator: "@cljwebdev",
        title: post.title,
        description,
        images,
      },
    };
  } catch (error) {
    rethrowUnlessBuilding(error);
    return {};
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // getPostBySlug only returns published posts, so this 404s unpublished/missing
  // slugs with a real 404 status instead of a soft-404 (HTTP 200 "Not Found").
  const post = await convex.query(api.blogPosts.getPostBySlug, { slug });
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${slug}`;
  const article = {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.excerpt,
    image: postImage(post),
    inLanguage: "en-US",
    datePublished: new Date(post.createdAt).toISOString(),
    dateModified: new Date(post.updatedAt).toISOString(),
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Chris Lane Jones",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Chris Lane Jones",
      url: SITE_URL,
    },
    mainEntityOfPage: url,
    ...(post.tags &&
      post.tags.length > 0 && { keywords: post.tags.join(", ") }),
    ...(post.audioUrl && {
      audio: { "@type": "AudioObject", name: `${post.title} (audio)`, contentUrl: post.audioUrl, encodingFormat: "audio/mpeg" },
    }),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      article,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  const body = withSectionIds(renderPostHtml(post.content));
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }}
      />
      {/* The body renders here on the server, so crawlers and AI tools get
          the full text. BlogPostPage mounts the widgets into this DOM. */}
      <ContentBoundary
        fallback={
          <CoastalPageShell>
            <article className="blog-content max-w-none mb-8" dangerouslySetInnerHTML={{ __html: body.html }} />
          </CoastalPageShell>
        }
      >
        <BlogPostPage params={{ slug }} initialPost={post} sections={body.sections}>
          <article
            className="blog-content max-w-none mb-8"
            dangerouslySetInnerHTML={{ __html: body.html }}
          />
        </BlogPostPage>
      </ContentBoundary>
    </>
  );
}
