import type { Paragraph as DocxParagraph, Table as DocxTable } from 'docx'
import type { FlashcardSet, Material, QuizSet } from './types'

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function safeFilename(title: string, extension: string): string {
  const base = title
    .replace(/[\\/:*?"<>|\r\n]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 70)
  return `${base || 'ludus-material'}.${extension}`
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    let copied = false
    try {
      copied = document.execCommand('copy')
    } catch {
      copied = false
    }
    area.remove()
    return copied
  }
}

export function downloadMarkdown(material: Material) {
  downloadBlob(
    safeFilename(material.title, 'md'),
    new Blob([material.raw], { type: 'text/markdown;charset=utf-8' }),
  )
}

export function downloadJson(material: Material) {
  const payload = material.quiz ?? material.flashcards ?? material.raw
  downloadBlob(
    safeFilename(material.title, 'json'),
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }),
  )
}

export function downloadPlainText(material: Material) {
  downloadBlob(
    safeFilename(material.title, 'txt'),
    new Blob([material.raw], { type: 'text/plain;charset=utf-8' }),
  )
}

function stripInline(text: string): string {
  return text
    .replace(/!\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim()
}

/**
 * Конвертує Markdown у масив параграфів docx.
 * Це навмисно спрощений конвертер: він зберігає структуру документа,
 * а не кожен нюанс Markdown.
 */
async function markdownToParagraphs(markdown: string) {
  const {
    Paragraph,
    TextRun,
    HeadingLevel,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
  } = await import('docx')

  const paragraphs: Array<DocxParagraph | DocxTable> = []
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let index = 0

  const headingLevels = [
    HeadingLevel.HEADING_1,
    HeadingLevel.HEADING_2,
    HeadingLevel.HEADING_3,
    HeadingLevel.HEADING_4,
    HeadingLevel.HEADING_5,
    HeadingLevel.HEADING_6,
  ]

  while (index < lines.length) {
    const line = lines[index]
    const trimmed = line.trim()

    if (!trimmed) {
      index += 1
      continue
    }

    // Блок коду
    if (trimmed.startsWith('```')) {
      index += 1
      const codeLines: string[] = []
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }
      index += 1
      paragraphs.push(
        new Paragraph({
          spacing: { after: 160 },
          children: [
            new TextRun({
              text: codeLines.join('\n'),
              font: 'Courier New',
              size: 20,
              color: '334155',
            }),
          ],
        }),
      )
      continue
    }

    // Таблиця
    if (trimmed.startsWith('|') && lines[index + 1]?.includes('|')) {
      const tableLines: string[] = []
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        tableLines.push(lines[index].trim())
        index += 1
      }
      const rows = tableLines
        .filter((row) => !/^\|?[\s:|-]+\|?$/.test(row))
        .map((row) =>
          row
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => stripInline(cell)),
        )
        .filter((row) => row.some(Boolean))

      if (rows.length) {
        paragraphs.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: rows.map(
              (cells, rowIndex) =>
                new TableRow({
                  tableHeader: rowIndex === 0,
                  children: cells.map(
                    (cell) =>
                      new TableCell({
                        shading: rowIndex === 0 ? { fill: 'EAF2FF' } : undefined,
                        children: [
                          new Paragraph({
                            children: [new TextRun({ text: cell, bold: rowIndex === 0, size: 20 })],
                          }),
                        ],
                      }),
                  ),
                }),
            ),
          }),
        )
        paragraphs.push(new Paragraph({ text: '', spacing: { after: 120 } }))
      }
      continue
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      const level = heading[1].length - 1
      paragraphs.push(
        new Paragraph({
          heading: headingLevels[level],
          children: [new TextRun({ text: stripInline(heading[2]) })],
          spacing: { before: level === 0 ? 120 : 180, after: 100 },
        }),
      )
      index += 1
      continue
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      paragraphs.push(
        new Paragraph({
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          },
          spacing: { after: 160 },
        }),
      )
      index += 1
      continue
    }

    const bullet = trimmed.match(/^[-*+]\s+(.+)$/)
    if (bullet) {
      paragraphs.push(
        new Paragraph({
          text: stripInline(bullet[1]),
          bullet: { level: 0 },
          spacing: { after: 80 },
        }),
      )
      index += 1
      continue
    }

    const numbered = trimmed.match(/^(\d+)[.)]\s+(.+)$/)
    if (numbered) {
      paragraphs.push(
        new Paragraph({
          text: `${numbered[1]}. ${stripInline(numbered[2])}`,
          indent: { left: 360, hanging: 240 },
          spacing: { after: 80 },
        }),
      )
      index += 1
      continue
    }

    const quote = trimmed.match(/^>\s?(.*)$/)
    if (quote) {
      paragraphs.push(
        new Paragraph({
          children: [new TextRun({ text: stripInline(quote[1]), italics: true, color: '475569' })],
          indent: { left: 480 },
          spacing: { after: 100 },
        }),
      )
      index += 1
      continue
    }

    paragraphs.push(
      new Paragraph({
        children: [new TextRun({ text: stripInline(trimmed), size: 22 })],
        spacing: { after: 120, line: 300 },
      }),
    )
    index += 1
  }

  return paragraphs
}

async function quizToParagraphs(quiz: QuizSet, material: Material) {
  const { Paragraph, TextRun, HeadingLevel } = await import('docx')
  const paragraphs: InstanceType<typeof Paragraph>[] = []
  const letters = ['А', 'Б', 'В', 'Г', 'Д', 'Е']

  paragraphs.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: quiz.title || material.title })],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${material.meta.subjectLabel} · ${material.meta.grade} клас · ${material.meta.topic}`,
          color: '475569',
          size: 20,
        }),
      ],
      spacing: { after: 160 },
    }),
  )

  if (quiz.description) {
    paragraphs.push(
      new Paragraph({
        children: [new TextRun({ text: quiz.description, italics: true })],
        spacing: { after: 200 },
      }),
    )
  }

  quiz.questions.forEach((question, questionIndex) => {
    paragraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [new TextRun({ text: `Питання ${questionIndex + 1}` })],
        spacing: { before: 200, after: 80 },
      }),
      new Paragraph({
        children: [new TextRun({ text: question.question, bold: true })],
        spacing: { after: 80 },
      }),
    )

    question.options.forEach((option, optionIndex) => {
      paragraphs.push(
        new Paragraph({
          text: `${letters[optionIndex] ?? optionIndex + 1}) ${stripInline(option)}`,
          indent: { left: 360 },
          spacing: { after: 50 },
        }),
      )
    })
  })

  paragraphs.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: 'Ключ відповідей' })],
      spacing: { before: 320, after: 120 },
    }),
  )

  quiz.questions.forEach((question, questionIndex) => {
    const correct = question.options[question.correctIndex] ?? ''
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${questionIndex + 1}. `, bold: true }),
          new TextRun({ text: stripInline(correct) }),
          ...(question.explanation
            ? [new TextRun({ text: ` — ${stripInline(question.explanation)}`, color: '475569' })]
            : []),
        ],
        spacing: { after: 80 },
      }),
    )
  })

  return paragraphs
}

async function flashcardsToParagraphs(cards: FlashcardSet, material: Material) {
  const { Paragraph, TextRun, HeadingLevel } = await import('docx')
  const paragraphs: InstanceType<typeof Paragraph>[] = []

  paragraphs.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: cards.title || material.title })],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${material.meta.subjectLabel} · ${material.meta.grade} клас · ${material.meta.topic}`,
          color: '475569',
          size: 20,
        }),
      ],
      spacing: { after: 200 },
    }),
  )

  if (cards.description) {
    paragraphs.push(
      new Paragraph({
        children: [new TextRun({ text: cards.description, italics: true })],
        spacing: { after: 200 },
      }),
    )
  }

  cards.cards.forEach((card, index) => {
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${index + 1}. ${stripInline(card.front)}`, bold: true }),
        ],
        spacing: { before: 140, after: 40 },
      }),
      new Paragraph({
        children: [new TextRun({ text: stripInline(card.back) })],
        indent: { left: 360 },
        spacing: { after: card.hint ? 30 : 100 },
      }),
    )
    if (card.hint) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: `Підказка: ${stripInline(card.hint)}`, italics: true, color: '64748B' }),
          ],
          indent: { left: 360 },
          spacing: { after: 100 },
        }),
      )
    }
  })

  return paragraphs
}

/** Формує справжній .docx: документ для друку або редагування у Word. */
export async function downloadMaterialDocx(material: Material) {
  const { Document, Packer, Paragraph, TextRun } = await import('docx')

  let children: Array<DocxParagraph | DocxTable>

  if (material.mode === 'quiz' && material.quiz) {
    children = await quizToParagraphs(material.quiz, material)
  } else if (material.mode === 'flashcards' && material.flashcards) {
    children = await flashcardsToParagraphs(material.flashcards, material)
  } else {
    children = await markdownToParagraphs(material.raw)
  }

  // Невеличкий колонтитул-підпис наприкінці документа
  children.push(
    new Paragraph({
      spacing: { before: 320 },
      children: [
        new TextRun({
          text: 'Створено в SchoolOS · Ludus. Перед використанням перевірте зміст і відповідність програмі.',
          color: '94A3B8',
          size: 16,
          italics: true,
        }),
      ],
    }),
  )

  const doc = new Document({
    title: material.title,
    creator: 'SchoolOS Ludus',
    description: `${material.meta.subjectLabel}, ${material.meta.grade} клас — ${material.meta.topic}`,
    sections: [
      {
        properties: {},
        children,
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  downloadBlob(safeFilename(material.title, 'docx'), blob)
}

/** Додає заголовок для роздруківки через window.print(). */
export function printMaterial() {
  window.print()
}
