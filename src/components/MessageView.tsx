import { memo } from 'react'
import type { Message } from '../lib/types'
import { Markdown } from './Markdown'

export const MessageView = memo(function MessageView({ message }: { message: Message }) {
  const { role, content, reasoning, pending, error } = message

  if (role === 'user') {
    return (
      <article aria-label="You" className="max-w-[85%] self-end rounded-3xl bg-surface px-4 py-2.5">
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{content}</p>
      </article>
    )
  }

  return (
    <article aria-label="Assistant" className="min-w-0">
      {reasoning && (
        <details className="mb-2 text-sm text-muted">
          <summary className="flex min-h-11 w-fit items-center">
            {pending && !content ? 'Thinking…' : 'Reasoning'}
          </summary>
          <p className="border-l-2 border-border pl-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
            {reasoning}
          </p>
        </details>
      )}
      {content && <Markdown text={content} />}
      {pending && !content && !reasoning && (
        <p role="status" className="animate-pulse text-muted">
          Working…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-danger [overflow-wrap:anywhere]">
          {error}
        </p>
      )}
    </article>
  )
})
