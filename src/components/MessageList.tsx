import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Chat } from '../lib/types'
import { MessageView } from './MessageView'

interface Props {
  chat: Chat
  onUseSeed: (seed: number) => void
}

export function MessageList({ chat, onUseSeed }: Props) {
  const box = useRef<HTMLDivElement>(null)
  // Follow the reply only while the reader is at the bottom.
  const follow = useRef(true)
  const lastTop = useRef(0)
  const count = chat.messages.length

  useLayoutEffect(() => {
    follow.current = true
  }, [chat.id, count])

  const scrollDown = () => {
    const el = box.current!
    if (follow.current) el.scrollTop = el.scrollHeight
  }
  useLayoutEffect(scrollDown, [chat.messages])

  // Stay at the bottom when the list shrinks: options or a keyboard appearing.
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(scrollDown)
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={box}
      role="log"
      aria-label="Conversation"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      // A picture makes the list taller only once it has loaded.
      onLoadCapture={scrollDown}
      onScroll={(e) => {
        const el = e.currentTarget
        // Content can grow before the event for our own scroll arrives, so
        // being away from the bottom counts only if the reader moved up.
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) follow.current = true
        else if (el.scrollTop < lastTop.current) follow.current = false
        lastTop.current = el.scrollTop
      }}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-4">
        {chat.messages.map((m, i) => (
          <MessageView key={`${chat.id}-${i}`} message={m} onUseSeed={onUseSeed} />
        ))}
      </div>
    </div>
  )
}
