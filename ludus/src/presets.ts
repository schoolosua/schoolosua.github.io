import type {
  AiProviderPreset,
  AiSettings,
  Difficulty,
  ExtraKey,
  GeneratorForm,
  MaterialType,
  Subject,
  WorkFormat,
} from './types'

export const MATERIAL_TYPES: MaterialType[] = [
  {
    id: 'worksheet',
    label: 'Робочий аркуш',
    icon: '📝',
    description: 'Структурований аркуш із теорією, завданнями та місцем для відповідей.',
    mode: 'text',
    countable: true,
    countLabel: 'завдань',
    defaultCount: 6,
  },
  {
    id: 'exercises',
    label: 'Збірка вправ',
    icon: '✏️',
    description: 'Набір тренувальних вправ із наростанням складності та ключем.',
    mode: 'text',
    countable: true,
    countLabel: 'вправ',
    defaultCount: 8,
  },
  {
    id: 'quiz',
    label: 'Тест',
    icon: '✅',
    description: 'Перевірочний тест із варіантами відповідей і поясненнями.',
    mode: 'quiz',
    countable: true,
    countLabel: 'питань',
    defaultCount: 10,
  },
  {
    id: 'game',
    label: 'Інтерактивна гра',
    icon: '🎮',
    description: 'Вікторина з таймером, балами, серією правильних відповідей і поясненнями.',
    mode: 'quiz',
    countable: true,
    countLabel: 'питань',
    defaultCount: 10,
  },
  {
    id: 'flashcards',
    label: 'Флеш-картки',
    icon: '🃏',
    description: 'Картки для запам’ятовування термінів, дат, формул і понять.',
    mode: 'flashcards',
    countable: true,
    countLabel: 'карток',
    defaultCount: 12,
  },
  {
    id: 'lesson',
    label: 'Модель уроку',
    icon: '🏫',
    description: 'Повний конспект уроку: мета, етапи, діяльність, оцінювання, рефлексія.',
    mode: 'text',
    countable: false,
  },
  {
    id: 'quest',
    label: 'Квест',
    icon: '🗺️',
    description: 'Сюжетна подорож зі станціями, завданнями, підказками та фінальним кодом.',
    mode: 'text',
    countable: true,
    countLabel: 'станцій',
    defaultCount: 5,
  },
  {
    id: 'project',
    label: 'Проєкт',
    icon: '🔬',
    description: 'Паспорт проєкту, етапи, ролі, дослідницькі питання та рубрика оцінювання.',
    mode: 'text',
    countable: false,
  },
  {
    id: 'didactic',
    label: 'Дидактична гра',
    icon: '🎲',
    description: 'Гра для класу: правила, раунди, матеріали, варіанти ускладнення.',
    mode: 'text',
    countable: false,
  },
  {
    id: 'presentation',
    label: 'Презентація',
    icon: '📊',
    description: 'Структура презентації з тезами, візуальними ідеями та нотатками.',
    mode: 'text',
    countable: true,
    countLabel: 'слайдів',
    defaultCount: 10,
  },
]

export const SUBJECTS: Subject[] = [
  {
    id: 'math',
    label: 'Математика',
    icon: '📐',
    example: 'Додавання дробів із різними знаменниками',
  },
  {
    id: 'algebra',
    label: 'Алгебра',
    icon: '➗',
    example: 'Квадратні рівняння та теорема Вієта',
  },
  {
    id: 'geometry',
    label: 'Геометрія',
    icon: '📏',
    example: 'Ознаки рівності трикутників',
  },
  {
    id: 'ukr',
    label: 'Українська мова',
    icon: '🇺🇦',
    example: 'Правопис префіксів роз- і без-',
  },
  {
    id: 'lit',
    label: 'Українська література',
    icon: '📖',
    example: 'Образна система повісті «Кайдашева сім’я»',
  },
  {
    id: 'history',
    label: 'Історія України',
    icon: '🏛️',
    example: 'Козацька доба: утворення Гетьманщини',
  },
  {
    id: 'world',
    label: 'Всесвітня історія',
    icon: '🌍',
    example: 'Промислова революція та її наслідки',
  },
  {
    id: 'geo',
    label: 'Географія',
    icon: '🗺️',
    example: 'Кліматичні пояси Землі',
  },
  {
    id: 'bio',
    label: 'Біологія',
    icon: '🧬',
    example: 'Будова клітини та функції органел',
  },
  {
    id: 'phys',
    label: 'Фізика',
    icon: '⚛️',
    example: 'Закон Ома для ділянки кола',
  },
  {
    id: 'chem',
    label: 'Хімія',
    icon: '🧪',
    example: 'Хімічні властивості кислот',
  },
  {
    id: 'eng',
    label: 'Англійська мова',
    icon: '🔤',
    example: 'Present Perfect vs Past Simple',
  },
  {
    id: 'german',
    label: 'Німецька мова',
    icon: '🇩🇪',
    example: 'Perfekt: утворення та вживання',
  },
  {
    id: 'inf',
    label: 'Інформатика',
    icon: '💻',
    example: 'Алгоритми та цикли в Python',
  },
  {
    id: 'art',
    label: 'Мистецтво',
    icon: '🎨',
    example: 'Український авангард 1920-х років',
  },
  {
    id: 'nature',
    label: 'Природознавство',
    icon: '🌱',
    example: 'Вода в природі та її властивості',
  },
  {
    id: 'health',
    label: 'Основи здоров’я',
    icon: '💚',
    example: 'Здорове харчування підлітків',
  },
  {
    id: 'civic',
    label: 'Громадянська освіта',
    icon: '🤝',
    example: 'Права та обов’язки громадянина',
  },
]

export const GRADES = Array.from({ length: 11 }, (_, index) => index + 1)

export const DIFFICULTIES: { id: Difficulty; label: string; hint: string }[] = [
  { id: 'easy', label: 'Легкий', hint: 'Базові поняття, багато підказок' },
  { id: 'medium', label: 'Середній', hint: 'Типовий рівень класу' },
  { id: 'hard', label: 'Поглиблений', hint: 'Аналіз, перенесення знань, творчість' },
  { id: 'adaptive', label: 'Адаптивний', hint: 'Три рівні складності в одному матеріалі' },
]

export const WORK_FORMATS: { id: WorkFormat; label: string; icon: string }[] = [
  { id: 'individual', label: 'Індивідуально', icon: '👤' },
  { id: 'pair', label: 'У парах', icon: '👥' },
  { id: 'group', label: 'У групах', icon: '👨‍👩‍👧' },
  { id: 'class', label: 'Фронтально', icon: '🏫' },
]

export const DURATIONS = [5, 10, 15, 20, 25, 30, 45]

export const EXTRAS: {
  key: ExtraKey
  label: string
  icon: string
  description: string
}[] = [
  {
    key: 'answers',
    label: 'Ключ відповідей',
    icon: '🔑',
    description: 'Додати правильні відповіді та короткі пояснення',
  },
  {
    key: 'differentiation',
    label: 'Диференціація',
    icon: '🪜',
    description: 'Завдання для трьох рівнів підготовки',
  },
  {
    key: 'nus',
    label: 'Компетентності НУШ',
    icon: '🧭',
    description: 'Прописати очікувані результати та компетентності',
  },
  {
    key: 'localContext',
    label: 'Український контекст',
    icon: '🇺🇦',
    description: 'Приклади з української культури, побуту, природи',
  },
  {
    key: 'visuals',
    label: 'Візуальні позначки',
    icon: '🖼️',
    description: 'Емодзі, рамки та місця для малюнків',
  },
  {
    key: 'gamification',
    label: 'Гейміфікація',
    icon: '🏆',
    description: 'Бали, рівні, бонуси та елементи змагання',
  },
]

export const AI_PROVIDERS: AiProviderPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    note: 'Потрібен API-ключ із платформи OpenAI (окремо від підписки ChatGPT Plus).',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    note: 'Швидкий сервіс із безкоштовним тарифом для старту.',
    keyUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    note: 'Доступ до моделей різних розробників через один ключ.',
    keyUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-large-latest',
    note: 'Європейський провайдер із безкоштовним пробним доступом.',
    keyUrl: 'https://console.mistral.ai/api-keys/',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.0-flash',
    note: 'OpenAI-сумісний endpoint Google AI Studio.',
    keyUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'custom',
    label: 'Інший OpenAI-сумісний',
    baseUrl: '',
    model: '',
    note: 'Локальний сервер (Ollama, LM Studio) або власний проксі з /chat/completions.',
  },
]

export function defaultForm(): GeneratorForm {
  return {
    subject: 'math',
    grade: 5,
    topic: '',
    typeId: 'worksheet',
    difficulty: 'medium',
    duration: 45,
    workFormat: 'class',
    count: 6,
    goals: '',
    extraRequirements: '',
    extras: {
      answers: true,
      differentiation: false,
      nus: true,
      localContext: true,
      visuals: true,
      gamification: false,
    },
  }
}

export function defaultAiSettings(): AiSettings {
  const openai = AI_PROVIDERS[0]
  return {
    providerId: openai.id,
    baseUrl: openai.baseUrl,
    apiKey: '',
    model: openai.model,
    temperature: 0.7,
    maxTokens: 2600,
  }
}

export function getMaterialType(id: string): MaterialType {
  return MATERIAL_TYPES.find((item) => item.id === id) ?? MATERIAL_TYPES[0]
}

export function getSubject(id: string): Subject {
  return SUBJECTS.find((item) => item.id === id) ?? SUBJECTS[0]
}

export function getDifficulty(id: string) {
  return DIFFICULTIES.find((item) => item.id === id) ?? DIFFICULTIES[1]
}

export function getWorkFormat(id: string) {
  return WORK_FORMATS.find((item) => item.id === id) ?? WORK_FORMATS[3]
}
