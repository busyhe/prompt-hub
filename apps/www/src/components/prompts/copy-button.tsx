import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Link2 } from 'lucide-react'
import { Button } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const previous = document.activeElement
    const field = document.createElement('textarea')
    field.value = text
    field.className = 'fixed left-0 top-0 opacity-0'
    try {
      document.body.appendChild(field)
      field.select()
      return document.execCommand('copy') === true
    } catch {
      return false
    } finally {
      field.remove()
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }
}

function ManualCopy({ text, onClose }: { text: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    if (typeof el.showModal === 'function') el.showModal()
    else el.setAttribute('open', '')
    el.querySelector('textarea')?.select()
    return () => el.close?.()
  }, [])
  return createPortal(
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label="手动复制"
      className="fixed inset-0 m-auto w-[min(90vw,32rem)] rounded-2xl border bg-card p-5 text-card-foreground shadow-xl backdrop:bg-black/50"
    >
      <p className="mb-3 font-medium">自动复制失败，请手动复制</p>
      <textarea
        readOnly
        aria-label="待复制内容"
        value={text}
        onFocus={(event) => event.currentTarget.select()}
        className="block w-full rounded-lg border bg-muted/50 p-3 text-sm"
        rows={5}
      />
      <div className="mt-4 flex justify-end">
        <Button onClick={onClose}>关闭</Button>
      </div>
    </dialog>,
    document.body,
  )
}

function useCopy() {
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState<string>()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy(text: string) {
    const ok = await copyText(text)
    clearTimeout(timer.current)
    setCopied(ok)
    if (ok) timer.current = setTimeout(() => setCopied(false), 1600)
    else setManual(text)
  }

  return {
    copied,
    copy,
    dialog: manual !== undefined && <ManualCopy text={manual} onClose={() => setManual(undefined)} />,
  }
}

export function CopyPromptButton({
  text,
  size = 'sm',
  variant = 'secondary',
  className,
  label = '复制 Prompt',
}: {
  text: string
  size?: 'sm' | 'default' | 'icon'
  variant?: 'secondary' | 'ghost' | 'outline' | 'default'
  className?: string
  label?: string
}) {
  const { copied, copy, dialog } = useCopy()
  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={cn('gap-1.5', className)}
        onClick={() => void copy(text)}
      >
        {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
        <span aria-live="polite" className={size === 'icon' ? 'sr-only' : undefined}>
          {copied ? '已复制' : label}
        </span>
      </Button>
      {dialog}
    </>
  )
}

export function ShareButton({
  id,
  title,
  size = 'sm',
  className,
}: {
  id: string
  title: string
  size?: 'sm' | 'default' | 'icon'
  className?: string
}) {
  const { copied, copy, dialog } = useCopy()
  const share = async () => {
    const url = new URL('/p/' + encodeURIComponent(id), window.location.origin).href
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch (err) {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') return
      }
    }
    await copy(url)
  }

  return (
    <>
      <Button type="button" size={size} variant="ghost" className={cn('gap-1.5', className)} onClick={share}>
        {copied ? <Check className="size-3.5 text-emerald-500" /> : <Link2 className="size-3.5" />}
        <span aria-live="polite" className={size === 'icon' ? 'sr-only' : undefined}>
          {copied ? '链接已复制' : '分享'}
        </span>
      </Button>
      {dialog}
    </>
  )
}
