export interface Model {
  id: string
  type: 'chat' | 'image'
}

export interface ToolStatus {
  id: string
  name: string
  status: 'running' | 'done' | 'error'
  message?: string
}

export interface Message {
  role: 'user' | 'assistant'
  content: string
  reasoning?: string
  /** URL of a saved image, or a data URL in incognito chats. */
  image?: string
  /** Full prompt the image was made from. */
  prompt?: string
  seed?: number
  /** Tools the reply used. Not saved. */
  tools?: ToolStatus[]
  /** The reply is still being generated. Not saved. */
  pending?: boolean
  /** Why the reply failed. Not saved. */
  error?: string
}

export interface Chat {
  id: string
  title: string
  model: string
  system?: string
  messages: Message[]
  /** Never sent to the history API: lives only in page memory. */
  incognito?: boolean
}

export type ChatSummary = Pick<Chat, 'id' | 'title'>
