import { useEffect, useState } from 'react'
import { Composer } from './components/Composer'
import { EmptyState } from './components/EmptyState'
import { ModelPicker } from './components/ModelPicker'
import { Shell } from './components/Shell'
import { Sidebar } from './components/Sidebar'
import { listModels } from './lib/api'
import type { Model } from './lib/types'

export function App() {
  const [models, setModels] = useState<Model[]>([])
  const [model, setModel] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    listModels()
      .then((list) => {
        setModels(list)
        setModel((m) => m || list[0]?.id || '')
      })
      .catch((e: Error) => setError(`Could not load models: ${e.message}`))
  }, [])

  return (
    <Shell
      sidebar={(close) => (
        <Sidebar chats={[]} onNew={close} onOpen={close} onRemove={() => {}} />
      )}
      header={<ModelPicker models={models} value={model} onChange={setModel} />}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <EmptyState />
      </div>
      {error && (
        <p role="alert" className="px-4 text-center text-danger">
          {error}
        </p>
      )}
      <Composer placeholder="Message infergate" busy={false} onSend={() => {}} onStop={() => {}} />
    </Shell>
  )
}
