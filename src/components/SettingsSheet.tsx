import { SIZES, type Options } from '../lib/options'
import { Drawer } from './Drawer'
import { CloseIcon } from './icons'
import { field } from './ImageOptions'

interface Props {
  options: Options
  onChange: (change: Partial<Options>) => void
  system: string
  onSystem: (value: string) => void
  /** A chat model is picked: show what only applies to it. */
  chat: boolean
  imageModels: string[]
  seed: string
  onSeed: (seed: string) => void
  onClose: () => void
}

const row = 'flex flex-wrap items-center justify-between gap-2'

export function SettingsSheet(props: Props) {
  const { options, onChange, chat, onClose } = props
  return (
    <Drawer label="Settings" className="sheet" onClose={onClose}>
      <div className="flex flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className={row}>
          <h2 className="text-lg font-semibold">Settings</h2>
          <button
            type="button"
            aria-label="Close settings"
            className="tap grid place-items-center rounded-xl hover:bg-surface"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <label className={row}>
          Theme
          <select
            className={field}
            value={options.theme}
            onChange={(e) => onChange({ theme: e.target.value as Options['theme'] })}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>

        {chat && (
          <>
            <label className="flex flex-col gap-1">
              System prompt
              <textarea
                rows={3}
                className="rounded-xl border border-border bg-bg p-3 text-base md:text-sm"
                placeholder="Optional instructions for the model in this chat"
                value={props.system}
                onChange={(e) => props.onSystem(e.target.value)}
              />
            </label>

            <div>
              <div className="flex items-center gap-2">
                <label htmlFor="temperature" className="flex-1">
                  Temperature
                </label>
                <output htmlFor="temperature" className="text-sm text-muted">
                  {options.temperature?.toFixed(1) ?? 'default'}
                </output>
                <button
                  type="button"
                  className="tap rounded-xl px-3 text-sm hover:bg-surface disabled:opacity-40"
                  disabled={options.temperature === null}
                  onClick={() => onChange({ temperature: null })}
                >
                  Reset
                </button>
              </div>
              <input
                id="temperature"
                type="range"
                min="0"
                max="2"
                step="0.1"
                className="min-h-11 w-full accent-accent"
                value={options.temperature ?? 1}
                onChange={(e) => onChange({ temperature: Number(e.target.value) })}
              />
            </div>

            <fieldset className="flex flex-col gap-3 border-t border-border pt-3">
              <legend className="pr-2 text-sm text-muted">Pictures made in chat</legend>
              <label className={row}>
                Image model
                <select
                  className={field}
                  value={props.imageModels.includes(options.imageModel) ? options.imageModel : ''}
                  onChange={(e) => onChange({ imageModel: e.target.value })}
                >
                  <option value="">Automatic</option>
                  {props.imageModels.map((id) => (
                    <option key={id}>{id}</option>
                  ))}
                </select>
              </label>
              <label className={row}>
                Size
                <select
                  className={field}
                  value={options.size}
                  onChange={(e) => onChange({ size: e.target.value })}
                >
                  {SIZES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className={row}>
                Seed
                <input
                  inputMode="numeric"
                  placeholder="auto"
                  className={`${field} w-40`}
                  value={props.seed}
                  onChange={(e) => props.onSeed(e.target.value)}
                />
              </label>
            </fieldset>
          </>
        )}
      </div>
    </Drawer>
  )
}
