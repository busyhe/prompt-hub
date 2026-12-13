import { Link, useCanGoBack, useLocation, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export function BackToWall() {
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const fromWall = useLocation({ select: (location) => location.state.fromPromptWall })
  return (
    <Link
      to="/"
      preload={false}
      onClick={(event) => {
        if (
          !fromWall ||
          !canGoBack ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey
        )
          return
        event.preventDefault()
        router.history.back()
      }}
      className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      返回全部 Prompt
    </Link>
  )
}

export function PromptUnavailable() {
  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">暂时无法打开这条 Prompt</h1>
      <p role="alert" className="text-sm text-muted-foreground">
        数据源暂时不可用，请稍后重试。
      </p>
      <div className="flex items-center gap-5">
        <button
          type="button"
          className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
          onClick={() => window.location.reload()}
        >
          重新加载
        </button>
        <BackToWall />
      </div>
    </main>
  )
}
