import { useEffect, useState } from 'react'

export const THEME_STORAGE_KEY = 'study-theme-v1'

export function getSystemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function readThemePreference() {
  if (typeof window === 'undefined') return null
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'dark' || stored === 'light' ? stored : null
  } catch {
    return null
  }
}

function applyTheme(theme) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d131c' : '#f7f9fc')
}

export function useThemePreference() {
  const [preference, setPreference] = useState(readThemePreference)
  const [systemTheme, setSystemTheme] = useState(getSystemTheme)
  const theme = preference || systemTheme

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = event => setSystemTheme(event.matches ? 'dark' : 'light')
    query.addEventListener?.('change', onChange)
    if (!query.addEventListener) query.addListener?.(onChange)
    return () => {
      query.removeEventListener?.('change', onChange)
      if (!query.removeEventListener) query.removeListener?.(onChange)
    }
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setPreference(next)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // The selected theme still applies for this page when storage is unavailable.
    }
  }

  return { theme, toggleTheme }
}
