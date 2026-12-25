import { SIZES } from '../lib/options'

interface Props {
  size: string
  seed: string
  follow: string
  chatModels: string[]
  onSize: (size: string) => void
  onSeed: (seed: string) => void
  onFollow: (follow: string) => void
}

export const field = 'min-h-11 rounded-xl border border-border bg-bg px-2 text-base md:text-sm'

/** ImageOptions are the controls for an image model picked directly. */
export function ImageOptions({ size, seed, follow, chatModels, onSize, onSeed, onFollow }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <select aria-label="Image size" className={field} value={size} onChange={(e) => onSize(e.target.value)}>
        {SIZES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <input
        aria-label="Seed"
        title="Same seed and prompt give the same picture"
        inputMode="numeric"
        placeholder="Seed: auto"
        className={`${field} w-32`}
        value={seed}
        onChange={(e) => onSeed(e.target.value)}
      />
      <select
        aria-label="Follow-ups"
        title="Treat your next message as a change to the last image in this chat"
        className={`${field} max-w-full min-w-0`}
        value={follow}
        onChange={(e) => onFollow(e.target.value)}
      >
        <option value="off">Follow-ups: off</option>
        <option value="append">Follow-ups: append text</option>
        {chatModels.map((id) => (
          <option key={id} value={id}>
            Follow-ups: rewrite with {id}
          </option>
        ))}
      </select>
    </div>
  )
}
