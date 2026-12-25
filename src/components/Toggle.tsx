import type { ReactNode } from 'react'

export const chip =
  'tap flex items-center gap-2 rounded-full border border-border px-4 text-sm disabled:opacity-50'

interface Props {
  pressed: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

export function Toggle({ pressed, disabled, onClick, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      className={`${chip} aria-pressed:border-accent aria-pressed:text-accent`}
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${pressed ? 'bg-accent' : 'border border-muted'}`}
      />
      {children}
    </button>
  )
}
