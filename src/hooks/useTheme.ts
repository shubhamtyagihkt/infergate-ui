import { useEffect } from 'react'
import type { Options } from '../lib/options'

export function useTheme(theme: Options['theme']) {
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') delete root.dataset.theme
    else root.dataset.theme = theme
  }, [theme])
}
