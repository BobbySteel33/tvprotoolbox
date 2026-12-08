import type {
  BlockType,
  ScreenplayDocument,
  ScriptBlock,
  ScriptNote,
  TitlePageData,
} from '../types/screenplay'
import { createBlockId, DEFAULT_SETTINGS } from './screenplayEngine'

export function exportToFountain(doc: ScreenplayDocument): string {
  const lines: string[] = []
  const tp = doc.titlePage

  const hasTitlePage =
    tp.title.trim() || tp.author.trim() || tp.draftDate.trim() || tp.contact.trim()
  if (hasTitlePage) {
    lines.push(`Title: ${tp.title.trim() || doc.title}`)
    if (tp.credit.trim()) lines.push(`Credit: ${tp.credit.trim()}`)
    if (tp.author.trim()) lines.push(`Author: ${tp.author.trim()}`)
    if (tp.source.trim()) lines.push(`Source: ${tp.source.trim()}`)
    if (tp.draftDate.trim()) lines.push(`Draft date: ${tp.draftDate.trim()}`)
    if (tp.contact.trim()) {
      const contactLines = tp.contact.trim().split('\n')
      lines.push(`Contact:`)
      for (const c of contactLines) {
        lines.push(`    ${c}`)
      }
    }
    lines.push('')
  }

  const notesByBlock = new Map<string, ScriptNote[]>()
  for (const note of doc.notes) {
    if (note.resolved) continue
    const list = notesByBlock.get(note.blockId) ?? []
    list.push(note)
    notesByBlock.set(note.blockId, list)
  }

  for (let i = 0; i < doc.blocks.length; i += 1) {
    const block = doc.blocks[i]
    const text = block.text.trim()
    const needsLeadingBlank =
      i > 0 &&
      block.type !== 'dialogue' &&
      block.type !== 'parenthetical'

    if (needsLeadingBlank && lines[lines.length - 1] !== '') {
      lines.push('')
    }

    switch (block.type) {
      case 'scene': {
        const standardHeading = /^(INT\.|EXT\.|INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|EST\.)/i.test(text)
        lines.push(standardHeading ? text.toUpperCase() : `.${text.toUpperCase()}`)
        break
      }
      case 'action':
        lines.push(text)
        break
      case 'character':
        lines.push(text.toUpperCase())
        break
      case 'parenthetical': {
        const wrapped = text.startsWith('(') ? text : `(${text})`
        lines.push(wrapped)
        break
      }
      case 'dialogue':
        lines.push(text)
        break
      case 'transition': {
        const upper = text.toUpperCase()
        lines.push(upper.endsWith('TO:') ? upper : `> ${upper}`)
        break
      }
      case 'shot':
        lines.push(text.toUpperCase())
        break
      case 'centered':
        lines.push(`>${text}<`)
        break
    }

    const attachedNotes = notesByBlock.get(block.id)
    if (attachedNotes && attachedNotes.length > 0) {
      for (const note of attachedNotes) {
        lines.push(`[[${note.author ? `${note.author}: ` : ''}${note.text}]]`)
      }
    }
  }

  return lines.join('\n').trim() + '\n'
}

export function parseFountain(rawText: string, fallbackTitle = 'Imported Script'): ScreenplayDocument {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rawLines = normalized.split('\n')

  const titlePage: TitlePageData = {
    title: fallbackTitle,
    credit: 'Written by',
    author: '',
    source: '',
    draftDate: '',
    contact: '',
  }

  let bodyStart = 0
  if (/^(Title|Credit|Author|Authors|Source|Draft date|Contact|Copyright):/i.test(rawLines[0] || '')) {
    let currentKey = ''
    for (let i = 0; i < rawLines.length; i += 1) {
      const line = rawLines[i]
      if (!line.trim()) {
        bodyStart = i + 1
        break
      }
      const keyMatch = line.match(/^([A-Za-z\s]+):\s*(.*)$/)
      if (keyMatch && !line.startsWith('   ')) {
        currentKey = keyMatch[1].trim().toLowerCase()
        const val = keyMatch[2].trim()
        if (currentKey === 'title' && val) titlePage.title = val
        else if (currentKey === 'credit') titlePage.credit = val
        else if (currentKey === 'author' || currentKey === 'authors') titlePage.author = val
        else if (currentKey === 'source') titlePage.source = val
        else if (currentKey === 'draft date') titlePage.draftDate = val
        else if (currentKey === 'contact') titlePage.contact = val
      } else if (currentKey === 'contact') {
        titlePage.contact = titlePage.contact
          ? `${titlePage.contact}\n${line.trim()}`
          : line.trim()
      }
    }
  }

  const blocks: ScriptBlock[] = []
  const notes: ScriptNote[] = []
  let inDialogue = false

  for (let i = bodyStart; i < rawLines.length; i += 1) {
    const line = rawLines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      inDialogue = false
      continue
    }

    const noteMatch = trimmed.match(/^\[\[(.*)\]\]$/)
    if (noteMatch && blocks.length > 0) {
      notes.push({
        id: createBlockId(),
        blockId: blocks[blocks.length - 1].id,
        author: 'Note',
        text: noteMatch[1].trim(),
        createdAt: Date.now(),
        resolved: false,
      })
      continue
    }

    if (trimmed.startsWith('>') && trimmed.endsWith('<') && trimmed.length > 2) {
      blocks.push({
        id: createBlockId(),
        type: 'centered',
        text: trimmed.slice(1, -1).trim(),
      })
      inDialogue = false
      continue
    }

    if (trimmed.startsWith('>') && !trimmed.endsWith('<')) {
      blocks.push({
        id: createBlockId(),
        type: 'transition',
        text: trimmed.slice(1).trim().toUpperCase(),
      })
      inDialogue = false
      continue
    }

    if (
      (trimmed.startsWith('.') && !trimmed.startsWith('..')) ||
      /^(INT\.|EXT\.|INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|EST\.)\s/i.test(trimmed)
    ) {
      const heading = trimmed.startsWith('.') ? trimmed.slice(1).trim() : trimmed
      blocks.push({
        id: createBlockId(),
        type: 'scene',
        text: heading.toUpperCase(),
      })
      inDialogue = false
      continue
    }

    if (
      /^(FADE IN:|FADE OUT\.|FADE TO BLACK\.|[A-Z0-9\s]+TO:)$/.test(trimmed) &&
      trimmed === trimmed.toUpperCase()
    ) {
      blocks.push({
        id: createBlockId(),
        type: 'transition',
        text: trimmed,
      })
      inDialogue = false
      continue
    }

    const nextLine = (rawLines[i + 1] || '').trim()
    const isForcedChar = trimmed.startsWith('@')
    const looksLikeChar =
      !inDialogue &&
      nextLine.length > 0 &&
      (isForcedChar ||
        (trimmed === trimmed.toUpperCase() &&
          /[A-Z]/.test(trimmed) &&
          trimmed.length <= 40 &&
          !trimmed.endsWith('.')))

    if (looksLikeChar) {
      blocks.push({
        id: createBlockId(),
        type: 'character',
        text: (isForcedChar ? trimmed.slice(1).trim() : trimmed).toUpperCase(),
      })
      inDialogue = true
      continue
    }

    if (inDialogue) {
      if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
        blocks.push({
          id: createBlockId(),
          type: 'parenthetical',
          text: trimmed,
        })
      } else {
        blocks.push({
          id: createBlockId(),
          type: 'dialogue',
          text: trimmed,
        })
      }
      continue
    }

    blocks.push({
      id: createBlockId(),
      type: 'action',
      text: trimmed,
    })
  }

  if (blocks.length === 0) {
    blocks.push({ id: createBlockId(), type: 'scene', text: 'INT. LOCATION - DAY' })
    blocks.push({ id: createBlockId(), type: 'action', text: '' })
  }

  const now = Date.now()
  return {
    id: createBlockId(),
    title: titlePage.title || fallbackTitle,
    createdAt: now,
    updatedAt: now,
    titlePage,
    blocks,
    notes,
    settings: { ...DEFAULT_SETTINGS },
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const FDX_TYPE_MAP: Record<BlockType, string> = {
  scene: 'Scene Heading',
  action: 'Action',
  character: 'Character',
  dialogue: 'Dialogue',
  parenthetical: 'Parenthetical',
  transition: 'Transition',
  shot: 'Shot',
  centered: 'General',
}

const FROM_FDX_TYPE: Record<string, BlockType> = {
  'Scene Heading': 'scene',
  Action: 'action',
  Character: 'character',
  Dialogue: 'dialogue',
  Parenthetical: 'parenthetical',
  Transition: 'transition',
  Shot: 'shot',
  General: 'centered',
}

export function exportToFDX(doc: ScreenplayDocument, contdIds: Set<string>): string {
  const tp = doc.titlePage
  const paragraphs = doc.blocks
    .map((block) => {
      const fdxType = FDX_TYPE_MAP[block.type]
      let text = block.text
      if (block.type === 'character' && doc.settings.autoContd && contdIds.has(block.id)) {
        text = `${text.trim()} (CONT'D)`
      }
      const alignment = block.type === 'centered' ? ' Alignment="Center"' : ''
      return `    <Paragraph Type="${fdxType}"${alignment}>\n      <Text>${escapeXml(text)}</Text>\n    </Paragraph>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<FinalDraft DocumentType="Script" Template="No" Version="4">
  <Content>
${paragraphs}
  </Content>
  <TitlePage>
    <Content>
      <Paragraph Alignment="Center">
        <Text>${escapeXml(tp.title || doc.title)}</Text>
      </Paragraph>
      <Paragraph Alignment="Center">
        <Text>${escapeXml(tp.credit || 'Written by')}</Text>
      </Paragraph>
      <Paragraph Alignment="Center">
        <Text>${escapeXml(tp.author || '')}</Text>
      </Paragraph>
      <Paragraph Alignment="Left">
        <Text>${escapeXml([tp.draftDate, tp.contact].filter(Boolean).join('\n'))}</Text>
      </Paragraph>
    </Content>
  </TitlePage>
</FinalDraft>
`
}

export function parseFDX(xmlText: string, fallbackTitle = 'Imported FDX Script'): ScreenplayDocument {
  const parser = new DOMParser()
  const xml = parser.parseFromString(xmlText, 'application/xml')
  const contentEl = xml.querySelector('FinalDraft > Content')
  const paragraphs = contentEl ? Array.from(contentEl.querySelectorAll(':scope > Paragraph')) : []

  const blocks: ScriptBlock[] = []
  for (const para of paragraphs) {
    const rawType = para.getAttribute('Type') || 'Action'
    const mappedType: BlockType = FROM_FDX_TYPE[rawType] ?? 'action'
    const textNodes = Array.from(para.querySelectorAll('Text'))
    const text = textNodes.map((node) => node.textContent || '').join('')
    if (text.trim() || blocks.length === 0) {
      blocks.push({
        id: createBlockId(),
        type: mappedType,
        text,
      })
    }
  }

  const titleEl = xml.querySelector('FinalDraft > TitlePage > Content > Paragraph > Text')
  const parsedTitle = titleEl?.textContent?.trim() || fallbackTitle

  if (blocks.length === 0) {
    blocks.push({ id: createBlockId(), type: 'scene', text: 'INT. LOCATION - DAY' })
    blocks.push({ id: createBlockId(), type: 'action', text: '' })
  }

  const now = Date.now()
  return {
    id: createBlockId(),
    title: parsedTitle,
    createdAt: now,
    updatedAt: now,
    titlePage: {
      title: parsedTitle,
      credit: 'Written by',
      author: '',
      source: '',
      draftDate: '',
      contact: '',
    },
    blocks,
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}

export function exportToPlainText(doc: ScreenplayDocument, contdIds: Set<string>): string {
  const lines: string[] = []
  const pad = (n: number) => ' '.repeat(n)

  if (doc.titlePage.title) {
    lines.push(doc.titlePage.title.toUpperCase())
    if (doc.titlePage.author) {
      lines.push(`${doc.titlePage.credit || 'Written by'} ${doc.titlePage.author}`)
    }
    lines.push('')
    lines.push('='.repeat(60))
    lines.push('')
  }

  for (const block of doc.blocks) {
    const text = block.text.trim()
    switch (block.type) {
      case 'scene':
        lines.push('')
        lines.push(text.toUpperCase())
        lines.push('')
        break
      case 'action':
        lines.push(text)
        lines.push('')
        break
      case 'character': {
        const suffix = doc.settings.autoContd && contdIds.has(block.id) ? " (CONT'D)" : ''
        lines.push(`${pad(24)}${text.toUpperCase()}${suffix}`)
        break
      }
      case 'parenthetical':
        lines.push(`${pad(18)}${text}`)
        break
      case 'dialogue':
        lines.push(`${pad(13)}${text}`)
        lines.push('')
        break
      case 'transition':
        lines.push(
          /^FADE\s+IN\b/i.test(text) ? text.toUpperCase() : `${pad(42)}${text.toUpperCase()}`,
        )
        lines.push('')
        break
      case 'shot':
        lines.push(text.toUpperCase())
        lines.push('')
        break
      case 'centered':
        lines.push(`${pad(22)}${text}`)
        lines.push('')
        break
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function slugifyFilename(title: string, extension: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${clean || 'untitled-script'}.${extension}`
}
