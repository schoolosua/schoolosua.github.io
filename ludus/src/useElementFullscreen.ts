import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Повноекранний режим для будь-якого елемента.
 * Спочатку пробуємо нативний Fullscreen API, а якщо браузер його не підтримує
 * (наприклад, Safari на iPhone), вмикаємо CSS-фолбек: елемент розтягується
 * на весь viewport завдяки класу is-fullscreen.
 */
export function useElementFullscreen<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    function handleChange() {
      // Вихід із нативного повного екрана (ESC або кнопка браузера).
      if (!document.fullscreenElement) setIsFullscreen(false)
      else setIsFullscreen(true)
    }
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  const enter = useCallback(async () => {
    const element = ref.current
    if (!element) return
    setIsFullscreen(true)
    try {
      await element.requestFullscreen()
    } catch {
      // CSS-фолбек уже активний через isFullscreen.
    }
  }, [])

  const exit = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        // ігноруємо: браузер уже вийшов із повного екрана
      }
    }
    setIsFullscreen(false)
  }, [])

  const toggle = useCallback(() => {
    if (isFullscreen) return exit()
    return enter()
  }, [enter, exit, isFullscreen])

  // ESC для CSS-фолбеку, де нативного fullscreenchange не буде.
  useEffect(() => {
    if (!isFullscreen) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !document.fullscreenElement) void exit()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [exit, isFullscreen])

  return { ref, isFullscreen, enter, exit, toggle }
}
