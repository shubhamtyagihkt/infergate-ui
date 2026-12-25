import { useRef, useState, type ReactNode } from 'react'
import { copyText } from '../lib/clipboard'

export function CodeBlock({ language, children }: { language: string; children: ReactNode }) {
  const pre = useRef<HTMLPreElement>(null)
  const [label, setLabel] = useState('Copy')

  const copy = async () => {
    const ok = await copyText(pre.current!.textContent!.replace(/\n$/, ''))
    setLabel(ok ? 'Copied' : 'Copy failed')
    setTimeout(() => setLabel('Copy'), 1500)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-side">
      <div className="flex items-center justify-between border-b border-border pl-4 text-sm text-muted">
        <span>{language || 'code'}</span>
        <button type="button" className="tap px-4 hover:text-fg" onClick={copy}>
          {label}
        </button>
      </div>
      <pre ref={pre} tabIndex={0} className="overflow-x-auto p-4 text-sm leading-relaxed">
        {children}
      </pre>
    </div>
  )
}
