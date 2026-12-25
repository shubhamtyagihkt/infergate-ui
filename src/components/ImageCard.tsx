interface Props {
  src: string
  prompt?: string
  seed?: number
  onUseSeed: (seed: number) => void
}

const button = 'tap flex items-center rounded-xl px-3 text-sm font-medium hover:bg-surface'

export function ImageCard({ src, prompt, seed, onUseSeed }: Props) {
  // Only pictures this UI made or stored are loaded.
  if (!src.startsWith('data:image/png;base64,') && !src.startsWith('/api/chats/')) return null
  return (
    <figure className="mb-2 max-w-md">
      <img src={src} alt={prompt || 'Generated image'} className="w-full rounded-2xl" />
      <figcaption className="text-sm text-muted">
        <div className="flex flex-wrap items-center gap-1 text-fg">
          <a href={src} download={`infergate-${seed ?? 'image'}.png`} className={button}>
            Download
          </a>
          {seed != null && (
            <button type="button" className={button} onClick={() => onUseSeed(seed)}>
              Use seed {seed}
            </button>
          )}
        </div>
        {prompt && <p className="px-3 [overflow-wrap:anywhere]">{prompt}</p>}
      </figcaption>
    </figure>
  )
}
