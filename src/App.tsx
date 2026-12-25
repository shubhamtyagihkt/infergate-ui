import { useEffect, useState, useSyncExternalStore } from 'react'
import { Composer } from './components/Composer'
import { EmptyState } from './components/EmptyState'
import { IncognitoIcon } from './components/icons'
import { MessageList } from './components/MessageList'
import { ModelPicker } from './components/ModelPicker'
import { Shell } from './components/Shell'
import { Sidebar } from './components/Sidebar'
import { listModels } from './lib/api'
import { ChatSession } from './lib/session'
import type { Model } from './lib/types'

export function App() {
  const [session] = useState(() => new ChatSession())
  const { chats, chat, busy, error } = useSyncExternalStore(session.subscribe, session.snapshot)
  const [models, setModels] = useState<Model[]>([])
  const [model, setModel] = useState('')
  const [modelError, setModelError] = useState('')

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

  return (
    <Shell
      sidebar={(close) => (
        <Sidebar
          chats={chats}
          currentId={chat.incognito ? undefined : chat.id}
          onNew={(incognito) => {
            session.newChat(incognito)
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
        <MessageList chat={chat} />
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
      <Composer
        placeholder="Message infergate"
        busy={busy}
        disabled={!model}
        onSend={(text) => void session.send(text, { model })}
        onStop={() => session.stop()}
      />
    </Shell>
  )
}
