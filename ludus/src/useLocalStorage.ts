import { useEffect, useState } from 'react'

/**
 * Невеликий хук-обгортка над localStorage.
 * Якщо сховище недоступне (приватний режим, ліміт квоти), застосунок
 * продовжує працювати з початковим значенням у пам'яті.
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key)
      return stored ? (JSON.parse(stored) as T) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // ігноруємо: наприклад, вичерпано квоту localStorage
    }
  }, [key, value])

  return [value, setValue] as const
}
