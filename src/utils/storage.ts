import type { ScreenplayDocument } from '../types/screenplay'
import { createInitialScript } from '../data/templates'
import { DEFAULT_SETTINGS } from './screenplayEngine'

const STORAGE_KEY = 'scriptcoach.library.v1'
const ACTIVE_KEY = 'scriptcoach.active.v1'

let memoryDocs: ScreenplayDocument[] | null = null
let memoryActiveId: string | null = null

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Fallback to in-memory storage in restricted sandboxes
  }
}

export function normalizeLoadedDoc(raw: Partial<ScreenplayDocument>): ScreenplayDocument | null {
  if (!raw || typeof raw.id !== 'string' || !Array.isArray(raw.blocks)) {
    return null
  }
  const now = Date.now()
  return {
    id: raw.id,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : 'Untitled Script',
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
    titlePage: {
      title: raw.titlePage?.title ?? raw.title ?? 'UNTITLED SCRIPT',
      credit: raw.titlePage?.credit ?? 'Written by',
      author: raw.titlePage?.author ?? '',
      source: raw.titlePage?.source ?? '',
      draftDate: raw.titlePage?.draftDate ?? '',
      contact: raw.titlePage?.contact ?? '',
    },
    blocks: raw.blocks.length > 0 ? raw.blocks : [{ id: 'init-1', type: 'action', text: '' }],
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
  }
}

export function loadLibrary(): { docs: ScreenplayDocument[]; activeId: string } {
  if (memoryDocs && memoryDocs.length > 0) {
    return {
      docs: memoryDocs,
      activeId: memoryActiveId ?? memoryDocs[0].id,
    }
  }

  const raw = safeGetItem(STORAGE_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const docs = parsed
          .map((item) => normalizeLoadedDoc(item))
          .filter(
            (doc): doc is ScreenplayDocument =>
              doc !== null &&
              !(
                doc.title === 'The Hallway Clock' &&
                doc.titlePage.author === 'Film Studies Student'
              ),
          )
        if (docs.length > 0) {
          const savedActive = safeGetItem(ACTIVE_KEY)
          const activeId = docs.some((d) => d.id === savedActive)
            ? (savedActive as string)
            : docs[0].id
          memoryDocs = docs
          memoryActiveId = activeId
          saveLibrary(docs, activeId)
          return { docs, activeId }
        }
      }
    } catch {
      // Ignore corrupt storage and initialize cleanly
    }
  }

  const sample = createInitialScript()
  memoryDocs = [sample]
  memoryActiveId = sample.id
  saveLibrary(memoryDocs, sample.id)
  return { docs: memoryDocs, activeId: sample.id }
}

export function saveLibrary(docs: ScreenplayDocument[], activeId: string): void {
  memoryDocs = docs
  memoryActiveId = activeId
  safeSetItem(STORAGE_KEY, JSON.stringify(docs))
  safeSetItem(ACTIVE_KEY, activeId)
}
