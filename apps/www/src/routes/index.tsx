import { createFileRoute } from '@tanstack/react-router'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { PromptWall } from '@/components/prompts/prompt-wall'
import { getPrompts } from '@/server/prompts'
import { readFilters } from '@/lib/prompts/search'
import { siteConfig } from '@/config/site'

export const Route = createFileRoute('/')({
  validateSearch: readFilters,
  shouldReload: ({ cause }) => cause !== 'stay',
  loader: () => getPrompts(),
  head: () => ({
    links: [{ rel: 'canonical', href: siteConfig.url }],
  }),
  component: HomePage,
})

function HomePage() {
  const { items, source } = Route.useLoaderData()
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <div data-wrapper="" className="border-grid flex min-h-svh flex-1 flex-col">
      <SiteHeader />
      <main className="container-wrapper flex flex-1 flex-col">
        <section className="relative isolate">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_oklch,var(--color-primary)_10%,transparent),transparent_45%)]" />
          <div className="container py-9 text-center md:py-12">
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Prompt Hub</p>
            <h1 className="mt-3 text-[clamp(1.5rem,6vw,1.875rem)] font-semibold tracking-tight text-foreground sm:text-4xl md:text-5xl">
              收集、检索、复用你的 Prompt
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              按类型、标签或模型查找提示词，预览生成结果，复制原文或分享链接。
            </p>
            {source === 'mock' && (
              <p className="mt-3 text-xs text-muted-foreground/70">
                当前展示示例数据 · 连接 Notion 后可查看你发布的 Prompt
              </p>
            )}
          </div>
        </section>

        <section className="container pb-16">
          {source === 'unavailable' ? (
            <div role="alert" className="py-16 text-center text-sm text-muted-foreground">
              <p>暂时无法加载提示词，请稍后重试。</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 inline-block underline underline-offset-4"
              >
                重新加载
              </button>
            </div>
          ) : (
            <PromptWall
              items={items}
              filters={filters}
              onChange={(next) => void navigate({ search: next, replace: true, resetScroll: false })}
            />
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
