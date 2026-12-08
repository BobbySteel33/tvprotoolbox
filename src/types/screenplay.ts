export type BlockType =
  | 'scene'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'shot'
  | 'centered'

export interface ScriptBlock {
  id: string
  type: BlockType
  text: string
}

export interface TitlePageData {
  title: string
  credit: string
  author: string
  source: string
  draftDate: string
  contact: string
}

export interface ScriptNote {
  id: string
  blockId: string
  author: string
  text: string
  createdAt: number
  resolved: boolean
}

export interface ScriptSettings {
  showTitlePage: boolean
  showSceneNumbers: boolean
  autoContd: boolean
  autoCaps: boolean
  boldSceneHeadings: boolean
  showCoachBar: boolean
  pageHeader: string
  darkDesk: boolean
}

export interface ScreenplayDocument {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  titlePage: TitlePageData
  blocks: ScriptBlock[]
  notes: ScriptNote[]
  settings: ScriptSettings
}

export interface SceneSummary {
  sceneNumber: number
  blockId: string
  blockIndex: number
  heading: string
  intExt: string
  location: string
  timeOfDay: string
  pageNumber: number
  eighths: number
  characters: string[]
}

export interface CharacterSummary {
  name: string
  dialogueCount: number
  wordCount: number
  sceneNumbers: number[]
  sharePercent: number
}

export interface LocationSummary {
  name: string
  count: number
  sceneNumbers: number[]
  intExtTypes: string[]
}

export interface ScriptAnalysis {
  scenes: SceneSummary[]
  characters: CharacterSummary[]
  locations: LocationSummary[]
  contdBlockIds: Set<string>
  blockPageMap: Map<string, number>
  pageBreakBeforeIds: Map<string, number>
  sceneNumberByBlockId: Map<string, number>
  totalPages: number
  estimatedSeconds: number
  totalWords: number
  dialogueWords: number
  actionWords: number
  dialoguePercent: number
}

export interface AutocompleteSuggestion {
  label: string
  insertText: string
  detail: string
  mode: 'replace' | 'append'
}

export interface ScriptTemplate {
  id: string
  name: string
  summary: string
  category: string
  create: () => ScreenplayDocument
}
