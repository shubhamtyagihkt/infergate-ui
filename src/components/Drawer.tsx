import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  label: string
  onClose: () => void
  className?: string
  children: ReactNode
}

/** Drawer is a modal dialog: it traps focus, and Escape or the backdrop closes it. */
export function Drawer({ label, onClose, className = 'drawer', children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className={className}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // A click on the backdrop has the dialog itself as its target.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {children}
    </dialog>
  )
}
