import { streamAgent, type AgentEvent, type AgentRequest } from './agent'
import * as history from './history'
import { newId } from './id'
import { requestMessages } from './messages'
import type { Chat, ChatSummary, Message } from './types'

export type Settings = Omit<AgentRequest, 'messages'>

export interface SessionState {
  chats: ChatSummary[]
  chat: Chat
  busy: boolean
  /** A history request failed. */
  error: string
}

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

  async send(text: string, settings: Settings) {
    if (this.run) return
    const chat: Chat = {
      ...this.current,
      model: settings.model,
      title: this.current.messages.length ? this.current.title : text.slice(0, 40),
      messages: [...this.current.messages, { role: 'user', content: text }],
    }
    const request = { ...settings, messages: requestMessages(chat) }
    chat.messages = [...chat.messages, { role: 'assistant', content: '', pending: true }]
    const run: Run = { chat, abort: new AbortController(), deleted: false }
    this.run = run
    this.error = ''
    this.replace(chat)

    const patch = (change: (reply: Message) => Partial<Message>) => {
      const messages = run.chat.messages.slice()
      const reply = messages[messages.length - 1]
      messages[messages.length - 1] = { ...reply, ...change(reply) }
      this.replace({ ...run.chat, messages })
    }

    try {
      await streamAgent(request, run.abort.signal, (event) => this.apply(event, patch))
    } catch (e) {
      if (!run.abort.signal.aborted) patch(() => ({ error: (e as Error).message }))
    }

    patch(() => ({ pending: false }))
    const reply = run.chat.messages[run.chat.messages.length - 1]
    if (!reply.content && !reply.reasoning && !reply.image && !reply.error) {
      this.replace({ ...run.chat, messages: run.chat.messages.slice(0, -1) })
    }
    this.run = undefined
    this.emit()
    if (!run.deleted) await this.save(run.chat)
  }

  private apply(event: AgentEvent, patch: (change: (reply: Message) => Partial<Message>) => void) {
    switch (event.type) {
      case 'delta':
        return patch((r) => ({ content: r.content + event.content }))
      case 'reasoning':
        return patch((r) => ({ reasoning: (r.reasoning ?? '') + event.content }))
      case 'error':
        return patch(() => ({ error: event.message }))
    }
  }
}
