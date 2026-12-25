import type { Model } from '../lib/types'

interface Props {
  models: Model[]
  value: string
  onChange: (id: string) => void
}

export function ModelPicker({ models, value, onChange }: Props) {
  const group = (label: string, type: Model['type']) => (
    <optgroup label={label}>
      {models
        .filter((m) => m.type === type)
        .map((m) => (
          <option key={m.id}>{m.id}</option>
        ))}
    </optgroup>
  )
  return (
    <select
      aria-label="Model"
      value={value}
      disabled={!models.length}
      className="min-h-11 min-w-0 max-w-64 [field-sizing:content] truncate rounded-xl bg-bg px-2 font-medium hover:bg-surface"
      onChange={(e) => onChange(e.target.value)}
    >
      {group('Chat', 'chat')}
      {group('Image', 'image')}
    </select>
  )
}
