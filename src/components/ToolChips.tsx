import type { ToolStatus } from '../lib/types'

const labels: Record<string, Record<ToolStatus['status'], string>> = {
  generate_image: { running: 'Generating image…', done: 'Image ready', error: 'Image not made' },
  get_weather: { running: 'Checking the weather…', done: 'Weather checked', error: 'Weather failed' },
}

const marks = { running: 'animate-pulse bg-accent', done: 'bg-accent', error: 'bg-danger' }

export function ToolChips({ tools }: { tools: ToolStatus[] }) {
  return (
    <ul aria-label="Tools" className="mb-2 flex flex-wrap gap-2">
      {tools.map((t) => (
        <li
          key={t.id}
          role="status"
          className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm text-muted [overflow-wrap:anywhere]"
        >
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${marks[t.status]}`} />
          {labels[t.name]?.[t.status] ?? `${t.name}: ${t.status}`}
          {t.message && ` (${t.message})`}
        </li>
      ))}
    </ul>
  )
}
