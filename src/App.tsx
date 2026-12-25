import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Composer } from './components/Composer'
import { EmptyState } from './components/EmptyState'
import { CloseIcon, IncognitoIcon, SettingsIcon } from './components/icons'
import { ImageOptions } from './components/ImageOptions'
import { MessageList } from './components/MessageList'
import { ModelPicker } from './components/ModelPicker'
import { SettingsSheet } from './components/SettingsSheet'
import { Shell } from './components/Shell'
import { Sidebar } from './components/Sidebar'
import { chip, Toggle } from './components/Toggle'
import { useLocation } from './hooks/useLocation'
import { useTheme } from './hooks/useTheme'
import { listModels } from './lib/api'
import { followMode, useOptions } from './lib/options'
import { ChatSession } from './lib/session'
import type { Model } from './lib/types'

export function App() {
  const [session] = useState(() => new ChatSession())
  const { chats, chat, busy, error } = useSyncExternalStore(session.subscribe, session.snapshot)
  const [models, setModels] = useState<Model[]>([])
  const [model, setModel] = useState('')
  const [modelError, setModelError] = useState('')
  const [options, setOptions] = useOptions()
  const [seed, setSeed] = useState('')
  const [settings, setSettings] = useState(false)
  const location = useLocation()
  useTheme(options.theme)
  const reuseSeed = useCallback((value: number) => setSeed(String(value)), [])

  const imageModel = models.some((m) => m.id === model && m.type === 'image')
  const chatModels = models.filter((m) => m.type === 'chat').map((m) => m.id)
  const imageModels = models.filter((m) => m.type === 'image').map((m) => m.id)
  const follow = followMode(options.follow, chatModels)

  useEffect(() => {
    listModels()
      .then((list) => {
        setModels(list)
        setModel((m) => m || list[0]?.id || '')
      })
      .catch((e: Error) => setModelError(`Could not load models: ${e.message}`))
    void session.refresh()
  }, [session])

  const open = async (id: string) => {
    const opened = await session.open(id)
    if (opened && models.some((m) => m.id === opened.model)) setModel(opened.model)
  }

  const send = (text: string) =>
    void (imageModel
      ? session.generate(text, { model, size: options.size, seed, follow })
      : session.send(text, {
          model,
          reasoning_effort: options.think ? undefined : 'none',
          temperature: options.temperature ?? undefined,
          location: location.coords,
          image: {
            model: imageModels.includes(options.imageModel) ? options.imageModel : undefined,
            size: options.size,
            seed,
          },
        }))

  return (
    <Shell
      sidebar={(close) => (
        <Sidebar
          chats={chats}
          currentId={chat.incognito ? undefined : chat.id}
          onNew={(incognito) => {
            session.newChat(incognito)
            setSeed('')
            close()
          }}
          onOpen={(id) => {
            void open(id)
            close()
          }}
          onRemove={(id) => void session.remove(id)}
        />
      )}
      header={
        <>
          <ModelPicker models={models} value={model} onChange={setModel} />
          <span className="flex-1" />
          {chat.incognito && (
            <p className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm">
              <IncognitoIcon /> <span className="max-sm:sr-only">Incognito</span>
            </p>
          )}
          <button
            type="button"
            aria-label="Settings"
            className="tap grid shrink-0 place-items-center rounded-xl hover:bg-surface"
            onClick={() => setSettings(true)}
          >
            <SettingsIcon />
          </button>
        </>
      }
    >
      {chat.messages.length ? (
        <MessageList chat={chat} onUseSeed={reuseSeed} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <EmptyState incognito={chat.incognito} />
        </div>
      )}
      {(modelError || error) && (
        <p role="alert" className="px-4 text-center text-danger">
          {modelError || error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2 px-3">
        {imageModel ? (
          <ImageOptions
            size={options.size}
            seed={seed}
            follow={follow}
            chatModels={chatModels}
            onSize={(size) => setOptions({ size })}
            onSeed={setSeed}
            onFollow={(value) => setOptions({ follow: value })}
          />
        ) : (
          <>
            <Toggle pressed={options.think} onClick={() => setOptions({ think: !options.think })}>
              Thinking
            </Toggle>
            <Toggle
              pressed={location.enabled}
              disabled={!location.available}
              onClick={location.toggle}
            >
              {location.locating ? 'Locating…' : 'Use my location'}
            </Toggle>
            {seed && (
              <button type="button" className={chip} onClick={() => setSeed('')}>
                Image seed {seed} <CloseIcon />
                <span className="sr-only">Clear</span>
              </button>
            )}
          </>
        )}
      </div>
      {!imageModel && location.message && (
        <p role="status" className="px-4 pt-1 text-center text-sm text-muted">
          {location.message}
        </p>
      )}
      <Composer
        placeholder={imageModel ? 'Describe an image' : 'Message infergate'}
        busy={busy}
        disabled={!model}
        onSend={send}
        onStop={() => session.stop()}
      />
      {settings && (
        <SettingsSheet
          options={options}
          onChange={setOptions}
          system={chat.system ?? ''}
          onSystem={(value) => session.setSystem(value)}
          chat={!imageModel}
          imageModels={imageModels}
          seed={seed}
          onSeed={setSeed}
          onClose={() => {
            setSettings(false)
            void session.saveSystem()
          }}
        />
      )}
    </Shell>
  )
}
