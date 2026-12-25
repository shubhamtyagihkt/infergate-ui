import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Composer } from './components/Composer'
import { EmptyState } from './components/EmptyState'
import { CloseIcon, IncognitoIcon } from './components/icons'
import { ImageOptions } from './components/ImageOptions'
import { MessageList } from './components/MessageList'
import { ModelPicker } from './components/ModelPicker'
import { Shell } from './components/Shell'
import { Sidebar } from './components/Sidebar'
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
  const reuseSeed = useCallback((value: number) => setSeed(String(value)), [])

  const imageModel = models.some((m) => m.id === model && m.type === 'image')
  const chatModels = models.filter((m) => m.type === 'chat').map((m) => m.id)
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
      : session.send(text, { model, image: { size: options.size, seed } }))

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
              <IncognitoIcon /> Incognito
            </p>
          )}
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
      <div className="px-3">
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
          seed && (
            <button
              type="button"
              className="tap mx-auto flex items-center gap-2 rounded-full border border-border px-4 text-sm"
              onClick={() => setSeed('')}
            >
              Image seed {seed} <CloseIcon />
              <span className="sr-only">Clear</span>
            </button>
          )
        )}
      </div>
      <Composer
        placeholder={imageModel ? 'Describe an image' : 'Message infergate'}
        busy={busy}
        disabled={!model}
        onSend={send}
        onStop={() => session.stop()}
      />
    </Shell>
  )
}
