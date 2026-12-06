// Спільні типи для конструктора матеріалів Ludus.

export type MaterialTypeId =
  | 'worksheet'
  | 'exercises'
  | 'quiz'
  | 'game'
  | 'flashcards'
  | 'lesson'
  | 'quest'
  | 'project'
  | 'didactic'
  | 'presentation'

/** Як показувати результат: як документ, як гру-вікторину або як флеш-картки. */
export type OutputMode = 'text' | 'quiz' | 'flashcards'

export type Difficulty = 'easy' | 'medium' | 'hard' | 'adaptive'
export type WorkFormat = 'individual' | 'pair' | 'group' | 'class'

export type ExtraKey =
  | 'answers'
  | 'differentiation'
  | 'nus'
  | 'localContext'
  | 'visuals'
  | 'gamification'

export interface MaterialType {
  id: MaterialTypeId
  label: string
  icon: string
  description: string
  mode: OutputMode
  /** Чи має сенс питати кількість завдань/питань/слайдів. */
  countable: boolean
  countLabel?: string
  defaultCount?: number
}

export interface Subject {
  id: string
  label: string
  icon: string
  example: string
}

export interface GeneratorForm {
  subject: string
  grade: number
  topic: string
  typeId: MaterialTypeId
  difficulty: Difficulty
  duration: number
  workFormat: WorkFormat
  count: number
  goals: string
  extraRequirements: string
  extras: Record<ExtraKey, boolean>
}

export interface QuizQuestion {
  question: string
  options: string[]
  correctIndex: number
  explanation?: string
}

export interface QuizSet {
  title: string
  description?: string
  timePerQuestion?: number
  questions: QuizQuestion[]
}

export interface Flashcard {
  front: string
  back: string
  hint?: string
}

export interface FlashcardSet {
  title: string
  description?: string
  cards: Flashcard[]
}

export interface MaterialMeta {
  subjectId: string
  subjectLabel: string
  grade: number
  topic: string
  difficultyLabel: string
  duration: number
  workFormatLabel: string
  typeLabel: string
}

export interface Material {
  id: string
  createdAt: string
  typeId: MaterialTypeId
  mode: OutputMode
  title: string
  prompt: string
  /** Сирий текст відповіді ШІ: Markdown для документів або JSON для ігор. */
  raw: string
  meta: MaterialMeta
  quiz?: QuizSet
  flashcards?: FlashcardSet
}

export interface AiSettings {
  providerId: string
  baseUrl: string
  apiKey: string
  model: string
  temperature: number
  maxTokens: number
}

export interface AiProviderPreset {
  id: string
  label: string
  baseUrl: string
  model: string
  note?: string
  keyUrl?: string
}

export interface PromptPair {
  system: string
  user: string
  combined: string
}
