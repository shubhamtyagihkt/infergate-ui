import { useLayoutEffect, useRef, useState } from 'react'
import { TOUCH, useMediaQuery } from '../hooks/useMediaQuery'
import { SendIcon, StopIcon } from './icons'

interface Props {
  placeholder: string
  busy: boolean
  /** Nothing can be sent yet. */
  disabled?: boolean
  onSend: (text: string) => void
  onStop: () => void
}

export function Composer({ placeholder, busy, disabled, onSend, onStop }: Props) {
  const [text, setText] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  // A touch keyboard has no Shift+Enter, so there Enter makes a new line.
  const touch = useMediaQuery(TOUCH)

  useLayoutEffect(() => {
    const el = input.current!
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const submit = () => {
    if (busy || disabled || !text.trim()) return
    onSend(text.trim())
    setText('')
  }

  return (
    <form
      className="mx-auto w-full max-w-3xl px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="flex items-end gap-2 rounded-3xl border border-border bg-surface p-2 focus-within:border-accent">
        <textarea
          ref={input}
          rows={1}
          value={text}
          aria-label="Message"
          placeholder={placeholder}
          enterKeyHint={touch ? 'enter' : 'send'}
          className="max-h-48 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-base outline-none"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || touch || e.nativeEvent.isComposing) return
            e.preventDefault()
            submit()
          }}
        />
        {busy ? (
          <button
            type="button"
            aria-label="Stop"
            onClick={onStop}
            className="tap grid place-items-center rounded-full bg-fg text-bg"
          >
            <StopIcon />
          </button>
        ) : (
          <button
            aria-label="Send"
            disabled={disabled || !text.trim()}
            className="tap grid place-items-center rounded-full bg-accent text-accent-fg disabled:opacity-40"
          >
            <SendIcon />
          </button>
        )}
      </div>
    </form>
  )
}
