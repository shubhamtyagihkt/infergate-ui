import { streamAgent, type AgentEvent, type AgentRequest } from './agent'
import * as history from './history'
import { newId } from './id'
import {
  dataUrl,
  generateImage,
  parseSeed,
  randomSeed,
  rewritePrompt,
  saveImage,
} from './images'
import { requestMessages } from './messages'
import type { Chat, ChatSummary, Message, ToolStatus } from './types'

/** What the seed box holds goes in as text, so a bad value shows as a failed reply. */
export type Settings = Omit<AgentRequest, 'messages' | 'image'> & {
  image?: { model?: string; size?: string; seed: string }
}

export interface ImageSettings {
  model: string
  size: string
  seed: string
  follow: string
}

export interface SessionState {
  chats: ChatSummary[]
  chat: Chat
  busy: boolean
  /** A history request failed. */
  error: string
}

type Patch = (change: (reply: Message) => Partial<Message>) => void

interface Run {
  chat: Chat
  abort: AbortController
  deleted: boolean
}

const emptyChat = (incognito: boolean): Chat => ({
  id: newId(),
  title: 'New chat',
  model: '',
  system: '',
  messages: [],
  incognito,
})

/**
 * ChatSession holds the open chat, the saved chat list and the one reply that may
 * be generating, which keeps going while another chat is open.
 */
export class ChatSession {
  private current = emptyChat(false)
  private saved: ChatSummary[] = []
  private run?: Run
  private error = ''
  private opened = 0
  private listeners = new Set<() => void>()
  private state = this.compute()

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  snapshot = () => this.state

  private compute(): SessionState {
    const live = this.run && !this.run.deleted && !this.run.chat.incognito ? this.run.chat : null
    const unsaved = live && !this.saved.some((c) => c.id === live.id)
    return {
      chats: unsaved ? [{ id: live.id, title: live.title }, ...this.saved] : this.saved,
      chat: this.current,
      busy: !!this.run,
      error: this.error,
    }
  }

  private emit() {
    this.state = this.compute()
    this.listeners.forEach((listener) => listener())
  }

  private fail(what: string, e: unknown) {
    this.error = `${what}: ${(e as Error).message}`
    this.emit()
  }

  /** replace stores a changed chat wherever it is in use. */
  private replace(chat: Chat) {
    if (this.current.id === chat.id) this.current = chat
    if (this.run?.chat.id === chat.id) this.run.chat = chat
    this.emit()
  }

  private show(chat: Chat) {
    // Leaving an incognito chat discards it, so stop working on it.
    if (this.run?.chat.incognito && this.run.chat.id !== chat.id) this.run.abort.abort()
    this.current = chat
    this.error = ''
    this.emit()
  }

  async refresh() {
    try {
      this.saved = await history.listChats()
      this.emit()
    } catch (e) {
      this.fail('Could not list chats', e)
    }
  }

  newChat(incognito: boolean) {
    this.opened++
    this.show(emptyChat(incognito))
  }

  async open(id: string): Promise<Chat | undefined> {
    const turn = ++this.opened
    try {
      const chat = this.run?.chat.id === id ? this.run.chat : await history.getChat(id)
      if (turn !== this.opened) return
      this.show(chat)
      return chat
    } catch (e) {
      this.fail('Could not open the chat', e)
    }
  }

  async remove(id: string) {
    if (this.run?.chat.id === id) {
      this.run.deleted = true
      this.run.abort.abort()
    }
    try {
      await history.deleteChat(id)
    } catch (e) {
      return this.fail('Could not delete the chat', e)
    }
    if (this.current.id === id) this.newChat(false)
    await this.refresh()
  }

  setSystem(system: string) {
    this.replace({ ...this.current, system })
  }

  /** saveSystem stores an edited prompt. An empty chat gets it with its first message. */
  async saveSystem() {
    // A chat that is generating is saved when its reply ends.
    if (this.current.messages.length && this.run?.chat.id !== this.current.id) {
      await this.save(this.current)
    }
  }

  stop() {
    this.run?.abort.abort()
  }

  private async save(chat: Chat) {
    if (chat.incognito) return
    try {
      await history.putChat(chat)
    } catch (e) {
      return this.fail('Could not save the chat', e)
    }
    await this.refresh()
  }

  /** send asks a chat model, which may use tools. */
  send(text: string, { image, ...settings }: Settings) {
    return this.reply(text, settings.model, async (run, patch) => {
      const request: AgentRequest = {
        ...settings,
        messages: requestMessages({ ...run.chat, messages: run.chat.messages.slice(0, -1) }),
      }
      if (image) request.image = { ...image, seed: parseSeed(image.seed) }
      await streamAgent(request, run.abort.signal, (event) => this.apply(event, run, patch))
    })
  }

  /**
   * generate asks an image model. A follow-up builds on the last picture in the
   * chat and keeps its seed, unless a seed is typed in.
   */
  generate(text: string, { model, size, seed, follow }: ImageSettings) {
    return this.reply(text, model, async (run, patch) => {
      const { signal } = run.abort
      const previous =
        follow === 'off' ? undefined : run.chat.messages.findLast((m) => m.image && m.prompt)
      const chosen = parseSeed(seed) ?? previous?.seed ?? randomSeed()
      patch(() => ({
        tools: [{ id: 'image', name: 'generate_image', status: 'running' }],
      }))
      let prompt = text
      if (previous?.prompt) {
        prompt =
          follow === 'append'
            ? `${previous.prompt}, ${text}`
            : await rewritePrompt(follow, previous.prompt, text, signal)
      }
      const b64 = await generateImage({ model, size, prompt, seed: chosen }, signal)
      patch(() => ({ tools: undefined }))
      await this.picture(run, patch, b64, prompt, chosen)
    })
  }

  private async reply(text: string, model: string, work: (run: Run, patch: Patch) => Promise<void>) {
    if (this.run) return
    const chat: Chat = {
      ...this.current,
      model,
      title: this.current.messages.length ? this.current.title : text.slice(0, 40),
      messages: [
        ...this.current.messages,
        { role: 'user', content: text },
        { role: 'assistant', content: '', pending: true },
      ],
    }
    const run: Run = { chat, abort: new AbortController(), deleted: false }
    this.run = run
    this.error = ''
    this.replace(chat)

    const patch: Patch = (change) => {
      const messages = run.chat.messages.slice()
      const reply = messages[messages.length - 1]
      messages[messages.length - 1] = { ...reply, ...change(reply) }
      this.replace({ ...run.chat, messages })
    }

    try {
      await work(run, patch)
    } catch (e) {
      if (!run.abort.signal.aborted) patch(() => ({ error: (e as Error).message }))
    }

    patch((r) => ({
      pending: false,
      // Nothing is still running once the reply is over.
      tools: r.tools?.map((t) => (t.status === 'running' ? { ...t, status: 'error' } : t)),
    }))
    const reply = run.chat.messages[run.chat.messages.length - 1]
    if (!reply.content && !reply.reasoning && !reply.image && !reply.error && !reply.tools) {
      this.replace({ ...run.chat, messages: run.chat.messages.slice(0, -1) })
    }
    this.run = undefined
    this.emit()
    if (!run.deleted) await this.save(run.chat)
  }

  /** picture shows an image at once, then stores it unless the chat is incognito. */
  private async picture(run: Run, patch: Patch, b64: string, prompt: string, seed: number) {
    patch(() => ({ image: dataUrl(b64), prompt, seed }))
    if (run.chat.incognito || run.deleted) return
    const image = await saveImage(run.chat.id, b64)
    patch(() => ({ image }))
  }

  private async apply(event: AgentEvent, run: Run, patch: Patch) {
    switch (event.type) {
      case 'delta':
        return patch((r) => ({ content: r.content + event.content }))
      case 'reasoning':
        return patch((r) => ({ reasoning: (r.reasoning ?? '') + event.content }))
      case 'tool_status': {
        const { id, name, status, message } = event
        return patch((r) => ({ tools: upsert(r.tools, { id, name, status, message }) }))
      }
      case 'image':
        return this.picture(run, patch, event.b64, event.prompt, event.seed)
      case 'error':
        return patch(() => ({ error: event.message }))
    }
  }
}

function upsert(tools: ToolStatus[] = [], tool: ToolStatus): ToolStatus[] {
  return tools.some((t) => t.id === tool.id)
    ? tools.map((t) => (t.id === tool.id ? tool : t))
    : [...tools, tool]
}
