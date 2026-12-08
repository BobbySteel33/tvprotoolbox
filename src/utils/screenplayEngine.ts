import type {
  AutocompleteSuggestion,
  BlockType,
  CharacterSummary,
  LocationSummary,
  SceneSummary,
  ScriptAnalysis,
  ScriptBlock,
  ScriptSettings,
} from '../types/screenplay'

export const DEFAULT_SETTINGS: ScriptSettings = {
  showTitlePage: false,
  showSceneNumbers: true,
  autoContd: true,
  autoCaps: true,
  boldSceneHeadings: true,
  showCoachBar: true,
  pageHeader: '',
  darkDesk: false,
}

export const BLOCK_META: Record<
  BlockType,
  {
    label: string
    shortLabel: string
    shortcut: string
    placeholder: string
    uppercase: boolean
    coachTip: string
    nextOnEnter: BlockType
  }
> = {
  scene: {
    label: 'Scene Heading',
    shortLabel: 'Scene',
    shortcut: '1',
    placeholder: 'INT. LOCATION - DAY',
    uppercase: true,
    coachTip:
      'Start with INT. or EXT., then the location and time of day (e.g. INT. CLASSROOM - DAY). Press Return for Action.',
    nextOnEnter: 'action',
  },
  action: {
    label: 'Action',
    shortLabel: 'Action',
    shortcut: '2',
    placeholder: 'Describe what the camera sees and hears in present tense...',
    uppercase: false,
    coachTip:
      'Write in present tense (3 to 4 lines max). Press Return for Character, or use number shortcuts 1-8 below.',
    nextOnEnter: 'character',
  },
  character: {
    label: 'Character',
    shortLabel: 'Character',
    shortcut: '3',
    placeholder: 'CHARACTER NAME',
    uppercase: true,
    coachTip:
      'Speaker name in ALL CAPS (add V.O. or O.S. if needed). Press Return for Parenthetical, or press Return again to skip to Dialogue.',
    nextOnEnter: 'parenthetical',
  },
  dialogue: {
    label: 'Dialogue',
    shortLabel: 'Dialogue',
    shortcut: '4',
    placeholder: 'Spoken dialogue...',
    uppercase: false,
    coachTip:
      'Write natural speech. Press Return for Action, or press Return twice to jump straight to the next Character.',
    nextOnEnter: 'action',
  },
  parenthetical: {
    label: 'Parenthetical',
    shortLabel: 'Paren',
    shortcut: '5',
    placeholder: '(whispering)',
    uppercase: false,
    coachTip:
      'Optional delivery cue like (whispering) or (beat). Press Return for Dialogue, or leave blank and press Return to skip.',
    nextOnEnter: 'dialogue',
  },
  transition: {
    label: 'Transition',
    shortLabel: 'Transition',
    shortcut: '6',
    placeholder: 'CUT TO:',
    uppercase: true,
    coachTip:
      'Right-aligned cut cues like CUT TO:, SMASH CUT TO:, or FADE OUT. Press Return to start the next Scene Heading.',
    nextOnEnter: 'scene',
  },
  shot: {
    label: 'Shot',
    shortLabel: 'Shot',
    shortcut: '7',
    placeholder: 'CLOSE ON THE CLOCK',
    uppercase: true,
    coachTip:
      'Highlight a specific visual beat like CLOSE ON or POV when it matters to the story. Press Return for Action.',
    nextOnEnter: 'action',
  },
  centered: {
    label: 'Centered',
    shortLabel: 'Centered',
    shortcut: '8',
    placeholder: 'THE END',
    uppercase: false,
    coachTip:
      'Used for title cards, super text, or THE END. Press Return to continue with Action.',
    nextOnEnter: 'action',
  },
}

export const BLOCK_ORDER: BlockType[] = [
  'scene',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
  'shot',
  'centered',
]

const TAB_CYCLE_GENERAL: BlockType[] = [
  'action',
  'character',
  'transition',
  'scene',
  'shot',
  'centered',
]

const SCENE_PREFIXES = ['INT. ', 'EXT. ', 'INT./EXT. ', 'EXT./INT. ', 'EST. ']
const TIMES_OF_DAY = [
  'DAY',
  'NIGHT',
  'CONTINUOUS',
  'LATER',
  'MOMENTS LATER',
  'DAWN',
  'DUSK',
  'SAME TIME',
  'MORNING',
  'EVENING',
]
const TRANSITION_PRESETS = [
  'CUT TO:',
  'FADE IN:',
  'FADE OUT.',
  'SMASH CUT TO:',
  'MATCH CUT TO:',
  'DISSOLVE TO:',
  'FADE TO BLACK.',
  'INTERCUT WITH:',
]
const SHOT_PRESETS = [
  'CLOSE ON ',
  'ANGLE ON ',
  'POV - ',
  'INSERT - ',
  'WIDE SHOT - ',
  'TRACKING SHOT - ',
  'BACK TO SCENE',
]
const CHARACTER_EXTENSIONS = ['(V.O.)', '(O.S.)', '(O.C.)', '(CONT\'D)', '(FILTERED)']

export function createBlockId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

export function normalizeCharacterName(raw: string): string {
  return raw
    .trim()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
}

export function parseSceneHeading(raw: string): {
  intExt: string
  location: string
  timeOfDay: string
} {
  const cleaned = raw.trim().toUpperCase()
  const prefixMatch = cleaned.match(/^(INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+(.*)$/)
  const intExt = prefixMatch ? prefixMatch[1].replace(/\.$/, '') + '.' : 'SCENE'
  const rest = prefixMatch ? prefixMatch[2].trim() : cleaned

  const dashParts = rest.split(/\s+[-–—]\s+/)
  if (dashParts.length >= 2) {
    const timeOfDay = dashParts[dashParts.length - 1].trim()
    const location = dashParts.slice(0, -1).join(' - ').trim()
    return { intExt, location: location || 'UNTITLED LOCATION', timeOfDay }
  }

  return {
    intExt,
    location: rest || 'UNTITLED LOCATION',
    timeOfDay: '',
  }
}

export function detectAutoBlockType(
  currentType: BlockType,
  text: string,
  prevType: BlockType | null,
): BlockType {
  const trimmed = text.trim()
  if (!trimmed) return currentType

  if (currentType === 'action' || currentType === 'shot') {
    if (/^(INT\.|EXT\.|INT\/EXT\.|INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|EST\.)\s/i.test(trimmed)) {
      return 'scene'
    }
    if (
      /^(FADE IN:|FADE OUT\.|FADE TO BLACK\.|[A-Z0-9\s]+TO:)$/.test(trimmed.toUpperCase()) &&
      trimmed.length <= 28 &&
      (trimmed.toUpperCase().endsWith('TO:') ||
        /^FADE (IN:|OUT\.|TO BLACK\.)$/i.test(trimmed))
    ) {
      return 'transition'
    }
  }

  if (
    currentType === 'dialogue' &&
    trimmed.startsWith('(') &&
    (prevType === 'character' || prevType === 'dialogue')
  ) {
    return 'parenthetical'
  }

  return currentType
}

export function getNextTypeOnTab(
  currentType: BlockType,
  reverse: boolean,
  prevType: BlockType | null,
): BlockType {
  if (currentType === 'dialogue') {
    return reverse ? 'character' : 'parenthetical'
  }
  if (currentType === 'parenthetical') {
    return reverse ? 'dialogue' : 'dialogue'
  }
  if (currentType === 'character' && !reverse && prevType === 'dialogue') {
    return 'transition'
  }

  const index = TAB_CYCLE_GENERAL.indexOf(currentType)
  if (index === -1) return 'action'
  const delta = reverse ? -1 : 1
  return TAB_CYCLE_GENERAL[(index + delta + TAB_CYCLE_GENERAL.length) % TAB_CYCLE_GENERAL.length]
}

export function getNextTypeOnEnter(currentType: BlockType): BlockType {
  return BLOCK_META[currentType].nextOnEnter
}

export function formatTextForBlock(
  type: BlockType,
  text: string,
  autoCaps: boolean,
): string {
  const isSingleLineCue =
    type === 'scene' ||
    type === 'character' ||
    type === 'parenthetical' ||
    type === 'transition' ||
    type === 'shot'
  let cleaned = isSingleLineCue ? text.replace(/\r?\n/g, ' ') : text.replace(/^\r?\n+/, '')
  if (autoCaps && BLOCK_META[type].uppercase) {
    cleaned = cleaned.toUpperCase()
  }
  return cleaned
}

export function finalizeBlockText(type: BlockType, text: string): string {
  if (type === 'parenthetical') {
    const trimmed = text.trim()
    if (!trimmed) return ''
    const unwrapped = trimmed.replace(/^\(/, '').replace(/\)$/, '').trim()
    return unwrapped ? `(${unwrapped})` : ''
  }
  return text
}

function estimateWrappedLines(text: string, maxChars: number): number {
  const clean = text.trim()
  if (!clean) return 1
  const paragraphs = clean.split('\n')
  let total = 0
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      total += 1
      continue
    }
    const words = paragraph.split(/\s+/)
    let lines = 1
    let lineLen = 0
    for (const word of words) {
      if (lineLen === 0) {
        lineLen = word.length
      } else if (lineLen + 1 + word.length <= maxChars) {
        lineLen += 1 + word.length
      } else {
        lines += Math.max(1, Math.ceil(word.length / maxChars))
        lineLen = word.length % maxChars
      }
    }
    total += lines
  }
  return Math.max(1, total)
}

function getBlockLineMetrics(type: BlockType, text: string): { before: number; content: number } {
  switch (type) {
    case 'scene':
      return { before: 2, content: estimateWrappedLines(text, 60) }
    case 'action':
      return { before: 1, content: estimateWrappedLines(text, 60) }
    case 'character':
      return { before: 1, content: estimateWrappedLines(text, 38) }
    case 'parenthetical':
      return { before: 0, content: estimateWrappedLines(text, 25) }
    case 'dialogue':
      return { before: 0, content: estimateWrappedLines(text, 35) }
    case 'transition':
      return { before: 1, content: estimateWrappedLines(text, 60) }
    case 'shot':
      return { before: 1, content: estimateWrappedLines(text, 60) }
    case 'centered':
      return { before: 1, content: estimateWrappedLines(text, 50) }
  }
}

export function formatEighths(eighths: number): string {
  const safe = Math.max(1, Math.round(eighths))
  const whole = Math.floor(safe / 8)
  const rem = safe % 8
  if (whole === 0) return `${rem}/8`
  if (rem === 0) return `${whole} pg`
  return `${whole} ${rem}/8`
}

export function formatRuntime(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  if (mins === 0) return `${secs}s`
  return `${mins}m ${secs.toString().padStart(2, '0')}s`
}

const LINES_PER_PAGE = 54

export function analyzeScreenplay(blocks: ScriptBlock[]): ScriptAnalysis {
  const contdBlockIds = new Set<string>()
  const blockPageMap = new Map<string, number>()
  const pageBreakBeforeIds = new Map<string, number>()
  const sceneNumberByBlockId = new Map<string, number>()

  const scenes: SceneSummary[] = []
  const characterMap = new Map<
    string,
    { dialogueCount: number; wordCount: number; scenes: Set<number> }
  >()
  const locationMap = new Map<
    string,
    { count: number; scenes: Set<number>; intExtTypes: Set<string> }
  >()

  let lastSpeaker = ''
  let sawActionSinceLastSpeaker = false
  let currentSceneIndex = -1
  let currentSceneNumber = 0
  let currentSceneLines = 0

  let currentPage = 1
  let lineOnPage = 0

  let totalWords = 0
  let dialogueWords = 0
  let actionWords = 0

  const flushSceneEighths = () => {
    if (currentSceneIndex >= 0 && scenes[currentSceneIndex]) {
      const rawEighths = Math.max(1, Math.round((currentSceneLines / LINES_PER_PAGE) * 8))
      scenes[currentSceneIndex].eighths = rawEighths
    }
  }

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i]
    const trimmed = block.text.trim()
    const metrics = getBlockLineMetrics(block.type, block.text)
    const effectiveBefore = lineOnPage === 0 ? 0 : metrics.before
    const neededLines = effectiveBefore + metrics.content

    if (lineOnPage > 0 && lineOnPage + neededLines > LINES_PER_PAGE) {
      currentPage += 1
      lineOnPage = metrics.content
      pageBreakBeforeIds.set(block.id, currentPage)
    } else {
      lineOnPage += neededLines
    }

    blockPageMap.set(block.id, currentPage)

    const words = trimmed ? trimmed.split(/\s+/).length : 0
    totalWords += words

    if (block.type === 'dialogue' || block.type === 'parenthetical') {
      dialogueWords += words
    } else if (block.type === 'action' || block.type === 'shot') {
      actionWords += words
    }

    if (block.type === 'scene') {
      flushSceneEighths()
      currentSceneNumber += 1
      currentSceneLines = metrics.content + 1
      lastSpeaker = ''
      sawActionSinceLastSpeaker = false

      const parsed = parseSceneHeading(trimmed || 'UNTITLED SCENE')
      sceneNumberByBlockId.set(block.id, currentSceneNumber)
      scenes.push({
        sceneNumber: currentSceneNumber,
        blockId: block.id,
        blockIndex: i,
        heading: trimmed || 'UNTITLED SCENE',
        intExt: parsed.intExt,
        location: parsed.location,
        timeOfDay: parsed.timeOfDay,
        pageNumber: currentPage,
        eighths: 1,
        characters: [],
      })
      currentSceneIndex = scenes.length - 1

      if (parsed.location && parsed.location !== 'UNTITLED LOCATION') {
        const existingLoc = locationMap.get(parsed.location) ?? {
          count: 0,
          scenes: new Set<number>(),
          intExtTypes: new Set<string>(),
        }
        existingLoc.count += 1
        existingLoc.scenes.add(currentSceneNumber)
        existingLoc.intExtTypes.add(parsed.intExt)
        locationMap.set(parsed.location, existingLoc)
      }
    } else {
      currentSceneLines += neededLines
    }

    if (block.type === 'character' && trimmed) {
      const normalized = normalizeCharacterName(trimmed)
      if (normalized) {
        if (
          normalized === lastSpeaker &&
          sawActionSinceLastSpeaker &&
          !/\(CONT['’]D\)/i.test(trimmed)
        ) {
          contdBlockIds.add(block.id)
        }
        lastSpeaker = normalized
        sawActionSinceLastSpeaker = false

        const existingChar = characterMap.get(normalized) ?? {
          dialogueCount: 0,
          wordCount: 0,
          scenes: new Set<number>(),
        }
        existingChar.dialogueCount += 1
        if (currentSceneNumber > 0) {
          existingChar.scenes.add(currentSceneNumber)
          if (
            currentSceneIndex >= 0 &&
            !scenes[currentSceneIndex].characters.includes(normalized)
          ) {
            scenes[currentSceneIndex].characters.push(normalized)
          }
        }
        characterMap.set(normalized, existingChar)
      }
    } else if (block.type === 'dialogue' && lastSpeaker) {
      const existingChar = characterMap.get(lastSpeaker)
      if (existingChar) {
        existingChar.wordCount += words
      }
    } else if (block.type === 'action' || block.type === 'shot' || block.type === 'centered') {
      if (trimmed) {
        sawActionSinceLastSpeaker = true
      }
    } else if (block.type === 'transition') {
      lastSpeaker = ''
      sawActionSinceLastSpeaker = false
    }
  }

  flushSceneEighths()

  const totalCharWords = Array.from(characterMap.values()).reduce(
    (sum, item) => sum + item.wordCount,
    0,
  )

  const characters: CharacterSummary[] = Array.from(characterMap.entries())
    .map(([name, info]) => ({
      name,
      dialogueCount: info.dialogueCount,
      wordCount: info.wordCount,
      sceneNumbers: Array.from(info.scenes).sort((a, b) => a - b),
      sharePercent:
        totalCharWords > 0 ? Math.round((info.wordCount / totalCharWords) * 100) : 0,
    }))
    .sort((a, b) => b.dialogueCount - a.dialogueCount || a.name.localeCompare(b.name))

  const locations: LocationSummary[] = Array.from(locationMap.entries())
    .map(([name, info]) => ({
      name,
      count: info.count,
      sceneNumbers: Array.from(info.scenes).sort((a, b) => a - b),
      intExtTypes: Array.from(info.intExtTypes),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  const fractionalPages = Math.max(
    0.125,
    currentPage - 1 + Math.min(1, lineOnPage / LINES_PER_PAGE),
  )
  const estimatedSeconds = Math.round(fractionalPages * 60)
  const narrativeWords = dialogueWords + actionWords
  const dialoguePercent =
    narrativeWords > 0 ? Math.round((dialogueWords / narrativeWords) * 100) : 0

  return {
    scenes,
    characters,
    locations,
    contdBlockIds,
    blockPageMap,
    pageBreakBeforeIds,
    sceneNumberByBlockId,
    totalPages: Math.max(1, currentPage),
    estimatedSeconds,
    totalWords,
    dialogueWords,
    actionWords,
    dialoguePercent,
  }
}

export function getAutocompleteSuggestions(
  block: ScriptBlock,
  analysis: ScriptAnalysis,
): AutocompleteSuggestion[] {
  const raw = block.text
  const upper = raw.toUpperCase()
  const trimmedUpper = upper.trim()

  if (block.type === 'scene') {
    const dashMatch = upper.match(/^(.*?\s-\s*)([A-Z\s]*)$/)
    if (dashMatch) {
      const base = dashMatch[1]
      const partialTime = dashMatch[2].trim()
      return TIMES_OF_DAY.filter(
        (time) => time.startsWith(partialTime) && time !== partialTime,
      )
        .slice(0, 6)
        .map((time) => ({
          label: time,
          insertText: `${base}${time}`,
          detail: 'Time of day',
          mode: 'replace',
        }))
    }

    const prefixMatch = upper.match(/^(INT\.\/EXT\.|EXT\.\/INT\.|INT\.|EXT\.|EST\.)\s+(.*)$/)
    if (prefixMatch) {
      const prefix = prefixMatch[1]
      const partialLoc = prefixMatch[2].trim()
      if (!partialLoc.includes(' -')) {
        return analysis.locations
          .map((loc) => loc.name)
          .filter(
            (name) =>
              name.includes(partialLoc) &&
              name !== partialLoc,
          )
          .slice(0, 6)
          .map((loc) => ({
            label: `${prefix} ${loc} - `,
            insertText: `${prefix} ${loc} - `,
            detail: 'Existing location',
            mode: 'replace',
          }))
      }
      return []
    }

    if (trimmedUpper.length > 0 && trimmedUpper.length <= 8) {
      return SCENE_PREFIXES.filter(
        (prefix) => prefix.startsWith(trimmedUpper) && prefix.trim() !== trimmedUpper,
      ).map((prefix) => ({
        label: prefix.trim(),
        insertText: prefix,
        detail: 'Scene prefix',
        mode: 'replace',
      }))
    }
    return []
  }

  if (block.type === 'character') {
    const extMatch = upper.match(/^([^(]+)\(([^)]*)$/)
    if (extMatch) {
      const base = extMatch[1].trimEnd()
      const partialExt = `(${extMatch[2].trim()}`
      return CHARACTER_EXTENSIONS.filter(
        (ext) => ext.startsWith(partialExt) && ext !== `${partialExt})`,
      ).map((ext) => ({
        label: ext,
        insertText: `${base} ${ext}`,
        detail: 'Character extension',
        mode: 'replace',
      }))
    }

    if (trimmedUpper.length >= 1) {
      return analysis.characters
        .map((char) => char.name)
        .filter((name) => name.startsWith(trimmedUpper) && name !== trimmedUpper)
        .slice(0, 6)
        .map((name) => ({
          label: name,
          insertText: name,
          detail: 'Character',
          mode: 'replace',
        }))
    }
    return []
  }

  if (block.type === 'transition' && trimmedUpper.length >= 1) {
    return TRANSITION_PRESETS.filter(
      (preset) => preset.startsWith(trimmedUpper) && preset !== trimmedUpper,
    )
      .slice(0, 5)
      .map((preset) => ({
        label: preset,
        insertText: preset,
        detail: 'Transition',
        mode: 'replace',
      }))
  }

  if (block.type === 'shot' && trimmedUpper.length >= 1) {
    return SHOT_PRESETS.filter(
      (preset) => preset.startsWith(trimmedUpper) && preset.trim() !== trimmedUpper,
    )
      .slice(0, 5)
      .map((preset) => ({
        label: preset.trim(),
        insertText: preset,
        detail: 'Camera shot',
        mode: 'replace',
      }))
  }

  return []
}
