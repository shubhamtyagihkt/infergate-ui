import { expect, test } from 'vitest'
import { followMode, loadOptions } from './options'

test('keeps saved options over the defaults and survives bad JSON', () => {
  localStorage.setItem('opts', '{"size":"768x768"}')
  expect(loadOptions()).toMatchObject({ size: '768x768', think: true, temperature: null })
  localStorage.setItem('opts', '{')
  expect(loadOptions().size).toBe('512x512')
})

test('follow-ups default to a rewrite model when there is one', () => {
  expect(followMode(null, ['qwen3.5'])).toBe('qwen3.5')
  expect(followMode('gone', ['other'])).toBe('append')
  expect(followMode('off', ['qwen3.5'])).toBe('off')
})
