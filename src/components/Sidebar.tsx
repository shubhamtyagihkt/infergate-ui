import type { ChatSummary } from '../lib/types'
import { CloseIcon, IncognitoIcon, PlusIcon } from './icons'

interface Props {
  chats: ChatSummary[]
  currentId?: string
  onNew: (incognito: boolean) => void
  onOpen: (id: string) => void
  onRemove: (id: string) => void
}

const action = 'tap flex w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-surface'

export function Sidebar({ chats, currentId, onNew, onOpen, onRemove }: Props) {
  return (
    <nav
      aria-label="Chats"
      className="flex h-full flex-col bg-side pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    >
      <p className="px-5 pt-4 pb-2 text-lg font-semibold tracking-tight">infergate</p>
      <div className="px-2">
        <button type="button" className={action} onClick={() => onNew(false)}>
          <PlusIcon /> New chat
        </button>
        <button type="button" className={action} onClick={() => onNew(true)}>
          <IncognitoIcon /> New incognito chat
        </button>
      </div>
      <ul className="mt-2 min-h-0 flex-1 overflow-y-auto border-t border-border p-2">
        {chats.map((c) => (
          <li
            key={c.id}
            className={`group flex items-center rounded-xl hover:bg-surface ${c.id === currentId ? 'bg-surface' : ''}`}
          >
            <button
              type="button"
              className="tap min-w-0 flex-1 truncate px-3 text-left"
              aria-current={c.id === currentId ? 'page' : undefined}
              onClick={() => onOpen(c.id)}
            >
              {c.title}
            </button>
            <button
              type="button"
              aria-label={`Delete chat ${c.title}`}
              className="tap grid place-items-center rounded-xl text-muted hover:text-danger md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
              onClick={() => onRemove(c.id)}
            >
              <CloseIcon />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
