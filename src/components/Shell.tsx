import { useState, type ReactNode } from 'react'
import { DESKTOP, useMediaQuery } from '../hooks/useMediaQuery'
import { Drawer } from './Drawer'
import { MenuIcon } from './icons'

interface Props {
  /** The sidebar; `close` dismisses the drawer on phones after a choice. */
  sidebar: (close: () => void) => ReactNode
  header: ReactNode
  children: ReactNode
}

/** Shell places the sidebar beside the content on wide screens and in a drawer on narrow ones. */
export function Shell({ sidebar, header, children }: Props) {
  const desktop = useMediaQuery(DESKTOP)
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const open = desktop ? !collapsed : drawer
  const close = () => setDrawer(false)

  return (
    <div className="flex h-dvh overflow-hidden">
      {desktop && !collapsed && (
        <aside className="w-72 shrink-0 border-r border-border">{sidebar(close)}</aside>
      )}
      {!desktop && drawer && (
        <Drawer label="Chat list" onClose={close}>
          {sidebar(close)}
        </Drawer>
      )}
      <main className="flex min-w-0 flex-1 flex-col pr-[env(safe-area-inset-right)]">
        <header className="flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
          <button
            type="button"
            aria-label={open ? 'Hide chat list' : 'Show chat list'}
            aria-expanded={open}
            className="tap grid shrink-0 place-items-center rounded-xl hover:bg-surface"
            onClick={() => (desktop ? setCollapsed(!collapsed) : setDrawer(!drawer))}
          >
            <MenuIcon />
          </button>
          {header}
        </header>
        {children}
      </main>
    </div>
  )
}
