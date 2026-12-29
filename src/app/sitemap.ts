import { MetadataRoute } from 'next'
import { ConvexHttpClient } from 'convex/browser'
import { api } from '../../convex/_generated/api'
import { projectHref } from '@/lib/projects'
import { SITE_URL } from '@/lib/structured-data'
import { rethrowUnlessBuilding } from '@/lib/isr-fallback'

import { HOME_EVENTS, eventHref } from '@/components/beachmag/events'

const BASE_URL = SITE_URL

export const revalidate = 86400 // once a day; admin saves refresh it at once (api/revalidate)

const staticPages = [
  '/',
  '/about',
  '/blog',
  '/browser-tabs',
  '/career-and-resume',
  '/conferences',
  '/contact',
  '/events',
  '/lets-meet',
  '/link-page',
  '/design-system',
  '/design-theory',
  '/projects',
  '/react-maintenance',
  '/site-history',
  '/site-map',
  '/wordpress-maintenance',
  '/admin-showcase',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Omit lastModified when no content-update date is tracked. Generating the
  // sitemap does not mean these pages (or conference-year indexes) changed.
  const staticUrls: MetadataRoute.Sitemap = staticPages.map((path) => ({
    url: path === '/' ? BASE_URL : `${BASE_URL}${path}`,
    changeFrequency: 'weekly',
    priority: path === '/' ? 1 : 0.8,
  }))

  // Unannounced events are noindex until they have details.
  const eventUrls: MetadataRoute.Sitemap = HOME_EVENTS.filter((event) => !event.secret).map((event) => ({
    url: `${BASE_URL}${eventHref(event)}`, changeFrequency: 'weekly', priority: 0.6,
  }))

  let conferenceUrls: MetadataRoute.Sitemap = []
  try {
    const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
    const confs = await convex.query(api.conferences.getAll, {})
    const seen = new Set<string>()
    conferenceUrls = confs.flatMap((conf) => {
      const entries: MetadataRoute.Sitemap = []
      const yearKey = String(conf.year)
      if (!seen.has(yearKey)) {
        seen.add(yearKey)
        entries.push({
          url: `${BASE_URL}/conferences/${conf.year}`,
          changeFrequency: 'monthly' as const,
          priority: 0.6,
        })
      }
      entries.push({
        url: `${BASE_URL}/conferences/${conf.year}/${conf.slug}`,
        lastModified: new Date(conf.updatedAt),
        changeFrequency: 'yearly' as const,
        priority: 0.5,
      })
      return entries
    })
  } catch (error) {
    console.error('Error fetching conferences for sitemap:', error)
    rethrowUnlessBuilding(error)
  }

  let projectUrls: MetadataRoute.Sitemap = []
  try {
    const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
    const projects = await convex.query(api.projects.getAll, {})
    projectUrls = projects.map((project) => ({
      url: `${BASE_URL}${projectHref(project)}`,
      lastModified: new Date(project.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))
  } catch (error) {
    console.error('Error fetching projects for sitemap:', error)
    rethrowUnlessBuilding(error)
  }

  // Straight from the query, like the lists above. This used to go through a
  // fetch cached for an hour, so a new post was missing from the sitemap.
  let blogUrls: MetadataRoute.Sitemap = []
  try {
    const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
    const posts = await convex.query(api.blogPosts.getAllPosts, {})
    blogUrls = posts.map((post) => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))
  } catch (error) {
    console.error('Error fetching blog posts for sitemap:', error)
    rethrowUnlessBuilding(error)
  }

  return [...staticUrls, ...eventUrls, ...conferenceUrls, ...projectUrls, ...blogUrls]
}
