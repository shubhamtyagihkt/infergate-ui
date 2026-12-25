import { useLayoutEffect, useRef } from 'react'
import type { Chat } from '../lib/types'
import { MessageView } from './MessageView'

export function MessageList({ chat }: { chat: Chat }) {
  const box = useRef<HTMLDivElement>(null)
  // Follow the reply only while the reader is at the bottom.
  const follow = useRef(true)
  const count = chat.messages.length

  useLayoutEffect(() => {
    follow.current = true
  }, [chat.id, count])

  useLayoutEffect(() => {
    const el = box.current!
    if (follow.current) el.scrollTop = el.scrollHeight
  }, [chat.messages])

  return (
    <div
      ref={box}
      role="log"
      aria-label="Conversation"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      onScroll={(e) => {
        const el = e.currentTarget
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      }}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-4">
        {chat.messages.map((m, i) => (
          <MessageView key={`${chat.id}-${i}`} message={m} />
        ))}
      </div>
    </div>
  )
}
