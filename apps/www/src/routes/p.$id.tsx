import { createFileRoute, notFound } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { PromptDetail } from '@/components/prompts/prompt-detail'
import { BackToWall, PromptUnavailable } from '@/components/prompts/prompt-detail-fallback'
import { getPrompt } from '@/server/prompts'
import { siteConfig } from '@/config/site'

// Keep the retry screen renderable during hydration and preserve the failure
// status on the initial HTML response.
const detailStatus = createMiddleware().server(async ({ next }) => {
  const result = await next()
  const { response } = result
  if (response.status === 200 && response.headers.has('Retry-After')) {
    return new Response(response.body, { status: 503, headers: response.headers })
  }
  return result
})

export const Route = createFileRoute('/p/$id')({
  server: { middleware: [detailStatus] },
  loader: async ({ params }) => {
    const item = await getPrompt({ data: params.id }).catch(() => 'unavailable' as const)
    if (item === 'unavailable') return null
    if (!item) throw notFound()
    return item
  },
  headers: ({ loaderData }) => (loaderData === null ? { 'Cache-Control': 'no-store', 'Retry-After': '60' } : undefined),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [] }
    const title = `${loaderData.title} · ${siteConfig.name}`
    const description = loaderData.description ?? loaderData.prompt.slice(0, 120)
    const url = `${siteConfig.url}/p/${loaderData.id}`
    const mediaUrl = loaderData.media[0]?.url
    const image =
      mediaUrl && (loaderData.type === 'image' || loaderData.type === 'webpage') ? mediaUrl : siteConfig.ogImage
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:type', content: 'article' },
        { property: 'og:url', content: url },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:image', content: image },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: image },
      ],
      links: [{ rel: 'canonical', href: url }],
      scripts: [
        {
          type: 'application/ld+json',
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CreativeWork',
            name: loaderData.title,
            description,
            url,
            genre: loaderData.type,
            keywords: loaderData.tags.join(','),
            dateCreated: loaderData.createdAt,
            inLanguage: 'zh-CN',
          }),
        },
      ],
    }
  },
  errorComponent: PromptUnavailable,
  component: PromptDetailPage,
})

function PromptDetailPage() {
  const item = Route.useLoaderData()
  if (!item) return <PromptUnavailable />

  return (
    <div data-wrapper="" className="border-grid flex min-h-svh flex-1 flex-col">
      <SiteHeader />
      <main className="container-wrapper flex flex-1 flex-col">
        <div className="container w-full max-w-7xl py-6 md:py-8 lg:pb-16">
          <BackToWall />

          <PromptDetail key={item.id} item={item} />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
