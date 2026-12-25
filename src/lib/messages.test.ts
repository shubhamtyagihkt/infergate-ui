import { expect, test } from 'vitest'
import { requestMessages } from './messages'

const chat = { id: 'a', title: 't', model: 'm' }

test('adds the system prompt and notes generated images', () => {
  const messages = requestMessages({
    ...chat,
    system: 'be brief',
    messages: [
      { role: 'user', content: 'a fox' },
      { role: 'assistant', content: 'Here.', image: '/x.png', prompt: 'a red fox', seed: 7 },
      { role: 'assistant', content: '', error: 'boom' },
    ],
  })
  expect(messages).toEqual([
    { role: 'system', content: 'be brief' },
    { role: 'user', content: 'a fox' },
    { role: 'assistant', content: 'Here.\n\n[generated an image: a red fox (seed 7)]' },
  ])
})
