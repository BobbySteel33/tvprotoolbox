import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  BlockType,
  ScreenplayDocument,
  ScriptBlock,
  ScriptSettings,
  ScriptTemplate,
  TitlePageData,
} from './types/screenplay'
import {
  analyzeScreenplay,
  createBlockId,
  detectAutoBlockType,
  finalizeBlockText,
  formatTextForBlock,
  getNextTypeOnEnter,
  getNextTypeOnTab,
} from './utils/screenplayEngine'
import { loadLibrary, saveLibrary } from './utils/storage'
import { TopBar } from './components/TopBar'
import { Sidebar, type SidebarTab } from './components/Sidebar'
import { ScriptEditor } from './components/ScriptEditor'
import { CoachBar } from './components/CoachBar'
import { LibraryModal } from './components/LibraryModal'
import { ExportModal } from './components/ExportModal'
import { PrintView } from './components/PrintView'

const MAX_HISTORY = 60

export function App() {
  const initial = useMemo(() => loadLibrary(), [])
  const [docs, setDocs] = useState<ScreenplayDocument[]>(initial.docs)
  const [activeDocId, setActiveDocId] = useState<string>(initial.activeId)
  const [activeBlockId, setActiveBlockId] = useState<string>(
    () => initial.docs.find((d) => d.id === initial.activeId)?.blocks[0]?.id ?? '',
  )
  const [focusRequest, setFocusRequest] = useState<{
    blockId: string
    caret?: 'start' | 'end' | number
    nonce: number
  } | null>(null)

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 980 : true,
  )
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('scenes')
  const [highlightedCharacter, setHighlightedCharacter] = useState<string | null>(null)
  const [findOpen, setFindOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  const [undoStack, setUndoStack] = useState<ScriptBlock[][]>([])
  const [redoStack, setRedoStack] = useState<ScriptBlock[][]>([])
  const lastTypingSnapshotRef = useRef<number>(0)

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) ?? docs[0],
    [docs, activeDocId],
  )

  const analysis = useMemo(
    () => analyzeScreenplay(activeDoc.blocks),
    [activeDoc.blocks],
  )

  const activeBlock = useMemo(
    () => activeDoc.blocks.find((b) => b.id === activeBlockId) ?? activeDoc.blocks[0],
    [activeDoc.blocks, activeBlockId],
  )

  const activePage = analysis.blockPageMap.get(activeBlock?.id ?? '') ?? 1

  const [savedAt, setSavedAt] = useState<number>(() => activeDoc.updatedAt)

  const saveStatus: 'saved' | 'saving' =
    activeDoc.updatedAt > savedAt ? 'saving' : 'saved'

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveLibrary(docs, activeDocId)
      setSavedAt(activeDoc.updatedAt)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [docs, activeDocId, activeDoc.updatedAt])

  useEffect(() => {
    document.title = `${activeDoc.title || 'Untitled Screenplay'} - ScriptCoach`
  }, [activeDoc.title])

  const requestFocus = useCallback(
    (blockId: string, caret: 'start' | 'end' | number = 'end') => {
      setActiveBlockId(blockId)
      setFocusRequest({ blockId, caret, nonce: Date.now() + Math.random() })
    },
    [],
  )

  const pushUndoSnapshot = useCallback((blocks: ScriptBlock[]) => {
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), blocks])
    setRedoStack([])
  }, [])

  const mutateActiveDoc = useCallback(
    (updater: (doc: ScreenplayDocument) => ScreenplayDocument) => {
      setDocs((prev) =>
        prev.map((doc) =>
          doc.id === activeDocId
            ? { ...updater(doc), updatedAt: Date.now() }
            : doc,
        ),
      )
    },
    [activeDocId],
  )

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return
    const previousBlocks = undoStack[undoStack.length - 1]
    setUndoStack((prev) => prev.slice(0, -1))
    setRedoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), activeDoc.blocks])
    mutateActiveDoc((doc) => ({ ...doc, blocks: previousBlocks }))
  }, [undoStack, activeDoc.blocks, mutateActiveDoc])

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return
    const nextBlocks = redoStack[redoStack.length - 1]
    setRedoStack((prev) => prev.slice(0, -1))
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), activeDoc.blocks])
    mutateActiveDoc((doc) => ({ ...doc, blocks: nextBlocks }))
  }, [redoStack, activeDoc.blocks, mutateActiveDoc])

  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      if (!mod) return

      if (event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setFindOpen(true)
      } else if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault()
        handleUndo()
      } else if (
        (event.key.toLowerCase() === 'z' && event.shiftKey) ||
        event.key.toLowerCase() === 'y'
      ) {
        event.preventDefault()
        handleRedo()
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [handleUndo, handleRedo])

  const handleTitleChange = (nextTitle: string) => {
    mutateActiveDoc((doc) => ({
      ...doc,
      title: nextTitle,
      titlePage: {
        ...doc.titlePage,
        title:
          doc.titlePage.title.toUpperCase() === doc.title.toUpperCase() || !doc.titlePage.title
            ? nextTitle.toUpperCase()
            : doc.titlePage.title,
      },
    }))
  }

  const handleUpdateSettings = (patch: Partial<ScriptSettings>) => {
    mutateActiveDoc((doc) => ({
      ...doc,
      settings: { ...doc.settings, ...patch },
    }))
  }

  const handleUpdateTitlePage = (patch: Partial<TitlePageData>) => {
    mutateActiveDoc((doc) => ({
      ...doc,
      titlePage: { ...doc.titlePage, ...patch },
    }))
  }

  const handleUpdateBlockText = (blockId: string, rawText: string) => {
    const now = Date.now()
    if (now - lastTypingSnapshotRef.current > 1200) {
      pushUndoSnapshot(activeDoc.blocks)
    }
    lastTypingSnapshotRef.current = now

    mutateActiveDoc((doc) => {
      const idx = doc.blocks.findIndex((b) => b.id === blockId)
      if (idx === -1) return doc
      const block = doc.blocks[idx]
      const prevType = idx > 0 ? doc.blocks[idx - 1].type : null
      const detectedType = detectAutoBlockType(block.type, rawText, prevType)
      const formattedText = formatTextForBlock(detectedType, rawText, doc.settings.autoCaps)

      const nextBlocks = doc.blocks.slice()
      nextBlocks[idx] = { ...block, type: detectedType, text: formattedText }
      return { ...doc, blocks: nextBlocks }
    })
  }

  const handleChangeBlockType = (blockId: string, nextType: BlockType) => {
    pushUndoSnapshot(activeDoc.blocks)
    mutateActiveDoc((doc) => {
      const nextBlocks = doc.blocks.map((block) => {
        if (block.id !== blockId) return block
        return {
          ...block,
          type: nextType,
          text: formatTextForBlock(nextType, block.text, doc.settings.autoCaps),
        }
      })
      return { ...doc, blocks: nextBlocks }
    })
    requestFocus(blockId, 'end')
  }

  const handleTabBlock = (blockId: string, reverse: boolean) => {
    const idx = activeDoc.blocks.findIndex((b) => b.id === blockId)
    if (idx === -1) return
    const current = activeDoc.blocks[idx]
    const prevType = idx > 0 ? activeDoc.blocks[idx - 1].type : null
    const nextType = getNextTypeOnTab(current.type, reverse, prevType)
    handleChangeBlockType(blockId, nextType)
  }

  const handleSplitBlock = (blockId: string, beforeText: string, afterText: string) => {
    const idx = activeDoc.blocks.findIndex((b) => b.id === blockId)
    if (idx === -1) return
    const current = activeDoc.blocks[idx]
    pushUndoSnapshot(activeDoc.blocks)

    const finalizedBefore = finalizeBlockText(
      current.type,
      formatTextForBlock(current.type, beforeText, activeDoc.settings.autoCaps),
    )
    const nextType = getNextTypeOnEnter(current.type)

    const isCycleBlock =
      current.type === 'action' ||
      current.type === 'character' ||
      current.type === 'parenthetical' ||
      current.type === 'dialogue'

    if (!finalizedBefore.trim() && !afterText.trim() && isCycleBlock) {
      mutateActiveDoc((doc) => {
        const nextBlocks = doc.blocks.slice()
        nextBlocks[idx] = { ...current, type: nextType, text: '' }
        return { ...doc, blocks: nextBlocks }
      })
      requestFocus(current.id, 'start')
      return
    }

    const newBlock: ScriptBlock = {
      id: createBlockId(),
      type: nextType,
      text: formatTextForBlock(nextType, afterText.trimStart(), activeDoc.settings.autoCaps),
    }

    mutateActiveDoc((doc) => {
      const nextBlocks = doc.blocks.slice()
      nextBlocks[idx] = { ...current, text: finalizedBefore }
      nextBlocks.splice(idx + 1, 0, newBlock)
      return { ...doc, blocks: nextBlocks }
    })

    requestFocus(newBlock.id, 'start')
  }

  const handleMergeWithPrev = (blockId: string) => {
    const idx = activeDoc.blocks.findIndex((b) => b.id === blockId)
    if (idx <= 0) return
    pushUndoSnapshot(activeDoc.blocks)

    const prevBlock = activeDoc.blocks[idx - 1]
    const currentBlock = activeDoc.blocks[idx]
    const mergeCaret = prevBlock.text.length

    mutateActiveDoc((doc) => {
      const nextBlocks = doc.blocks.slice()
      nextBlocks[idx - 1] = {
        ...prevBlock,
        text: prevBlock.text + currentBlock.text,
      }
      nextBlocks.splice(idx, 1)
      return {
        ...doc,
        blocks: nextBlocks,
        notes: doc.notes.map((n) =>
          n.blockId === blockId ? { ...n, blockId: prevBlock.id } : n,
        ),
      }
    })

    requestFocus(prevBlock.id, mergeCaret)
  }

  const handleAppendBlock = (type: BlockType) => {
    pushUndoSnapshot(activeDoc.blocks)
    const newBlock: ScriptBlock = {
      id: createBlockId(),
      type,
      text: type === 'scene' ? 'INT. ' : '',
    }
    mutateActiveDoc((doc) => ({
      ...doc,
      blocks: [...doc.blocks, newBlock],
    }))
    requestFocus(newBlock.id, 'end')
  }

  const handleMoveScene = (sceneIndex: number, direction: -1 | 1) => {
    const targetIndex = sceneIndex + direction
    if (targetIndex < 0 || targetIndex >= analysis.scenes.length) return

    pushUndoSnapshot(activeDoc.blocks)

    const sceneStarts = analysis.scenes.map((s) => s.blockIndex)
    const preamble = activeDoc.blocks.slice(0, sceneStarts[0])
    const slices: ScriptBlock[][] = sceneStarts.map((start, idx) => {
      const end = idx + 1 < sceneStarts.length ? sceneStarts[idx + 1] : activeDoc.blocks.length
      return activeDoc.blocks.slice(start, end)
    })

    const moved = slices.splice(sceneIndex, 1)[0]
    slices.splice(targetIndex, 0, moved)

    mutateActiveDoc((doc) => ({
      ...doc,
      blocks: [...preamble, ...slices.flat()],
    }))
  }

  const handleAddNote = (blockId: string, author: string, text: string) => {
    mutateActiveDoc((doc) => ({
      ...doc,
      notes: [
        {
          id: createBlockId(),
          blockId,
          author,
          text,
          createdAt: Date.now(),
          resolved: false,
        },
        ...doc.notes,
      ],
    }))
  }

  const handleToggleNoteResolved = (noteId: string) => {
    mutateActiveDoc((doc) => ({
      ...doc,
      notes: doc.notes.map((note) =>
        note.id === noteId ? { ...note, resolved: !note.resolved } : note,
      ),
    }))
  }

  const handleDeleteNote = (noteId: string) => {
    mutateActiveDoc((doc) => ({
      ...doc,
      notes: doc.notes.filter((note) => note.id !== noteId),
    }))
  }

  const handleOpenNotesForBlock = (blockId: string) => {
    setActiveBlockId(blockId)
    setSidebarTab('notes')
    setSidebarOpen(true)
  }

  const handleReplaceAll = (findText: string, replaceText: string): number => {
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(escaped, 'gi')
    let totalReplacements = 0

    pushUndoSnapshot(activeDoc.blocks)
    mutateActiveDoc((doc) => {
      const nextBlocks = doc.blocks.map((block) => {
        const matches = block.text.match(regex)
        if (!matches) return block
        totalReplacements += matches.length
        const replaced = block.text.replace(regex, replaceText)
        return {
          ...block,
          text: formatTextForBlock(block.type, replaced, doc.settings.autoCaps),
        }
      })
      return { ...doc, blocks: nextBlocks }
    })

    return totalReplacements
  }

  const switchToDoc = (doc: ScreenplayDocument) => {
    setActiveDocId(doc.id)
    setActiveBlockId(doc.blocks[0]?.id ?? '')
    setHighlightedCharacter(null)
    setUndoStack([])
    setRedoStack([])
  }

  const handleCreateFromTemplate = (template: ScriptTemplate) => {
    const nextDoc = template.create()
    setDocs((prev) => [nextDoc, ...prev])
    switchToDoc(nextDoc)
  }

  const handleDuplicateDoc = (id: string) => {
    const source = docs.find((d) => d.id === id)
    if (!source) return
    const now = Date.now()
    const idMap = new Map<string, string>()
    const clonedBlocks = source.blocks.map((block) => {
      const newId = createBlockId()
      idMap.set(block.id, newId)
      return { ...block, id: newId }
    })
    const copy: ScreenplayDocument = {
      ...source,
      id: createBlockId(),
      title: `${source.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
      titlePage: { ...source.titlePage, title: `${source.titlePage.title} (COPY)` },
      blocks: clonedBlocks,
      notes: source.notes.map((n) => ({
        ...n,
        id: createBlockId(),
        blockId: idMap.get(n.blockId) ?? clonedBlocks[0]?.id ?? '',
      })),
      settings: { ...source.settings },
    }
    setDocs((prev) => [copy, ...prev])
    switchToDoc(copy)
  }

  const handleDeleteDoc = (id: string) => {
    if (docs.length <= 1) return
    const remaining = docs.filter((d) => d.id !== id)
    setDocs(remaining)
    if (id === activeDocId && remaining[0]) {
      switchToDoc(remaining[0])
    }
  }

  const handleImportDoc = (imported: ScreenplayDocument) => {
    setDocs((prev) => [imported, ...prev])
    switchToDoc(imported)
  }

  return (
    <div className={`studio-shell ${activeDoc.settings.darkDesk ? 'theme-dark-desk' : ''}`}>
      <h1 className="sr-only">ScriptCoach Screenwriting Studio</h1>

      <TopBar
        title={activeDoc.title}
        onTitleChange={handleTitleChange}
        saveStatus={saveStatus}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        findOpen={findOpen}
        onToggleFind={() => setFindOpen((prev) => !prev)}
        settings={activeDoc.settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenLibrary={() => setLibraryOpen(true)}
        onOpenExport={() => setExportOpen(true)}
      />

      <div className="workspace-body">
        <Sidebar
          open={sidebarOpen}
          activeTab={sidebarTab}
          onTabChange={setSidebarTab}
          onCloseMobile={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 980) {
              setSidebarOpen(false)
            }
          }}
          analysis={analysis}
          activeBlockId={activeBlock?.id ?? ''}
          highlightedCharacter={highlightedCharacter}
          onHighlightCharacter={setHighlightedCharacter}
          onJumpToBlock={(blockId) => requestFocus(blockId, 'end')}
          onMoveScene={handleMoveScene}
          onAddScene={() => handleAppendBlock('scene')}
          notes={activeDoc.notes}
          onAddNote={handleAddNote}
          onToggleNoteResolved={handleToggleNoteResolved}
          onDeleteNote={handleDeleteNote}
        />

        <ScriptEditor
          doc={activeDoc}
          analysis={analysis}
          activeBlockId={activeBlock?.id ?? ''}
          focusRequest={focusRequest}
          highlightedCharacter={highlightedCharacter}
          findOpen={findOpen}
          onCloseFind={() => setFindOpen(false)}
          onSelectBlock={setActiveBlockId}
          onUpdateBlockText={handleUpdateBlockText}
          onChangeBlockType={handleChangeBlockType}
          onTabBlock={handleTabBlock}
          onSplitBlock={handleSplitBlock}
          onMergeWithPrev={handleMergeWithPrev}
          onAppendBlock={handleAppendBlock}
          onUpdateTitlePage={handleUpdateTitlePage}
          onOpenNotesForBlock={handleOpenNotesForBlock}
          onReplaceAll={handleReplaceAll}
        />
      </div>

      <CoachBar
        activeType={activeBlock?.type ?? 'action'}
        onSelectType={(type) => {
          if (activeBlock) handleChangeBlockType(activeBlock.id, type)
        }}
        showCoachTip={activeDoc.settings.showCoachBar}
        analysis={analysis}
        activePage={activePage}
      />

      <LibraryModal
        open={libraryOpen}
        docs={docs}
        activeDocId={activeDoc.id}
        onClose={() => setLibraryOpen(false)}
        onSelectDoc={(id) => {
          const found = docs.find((d) => d.id === id)
          if (found) switchToDoc(found)
        }}
        onCreateFromTemplate={handleCreateFromTemplate}
        onDuplicateDoc={handleDuplicateDoc}
        onDeleteDoc={handleDeleteDoc}
      />

      <ExportModal
        open={exportOpen}
        doc={activeDoc}
        analysis={analysis}
        onClose={() => setExportOpen(false)}
        onImportDoc={handleImportDoc}
      />

      <PrintView doc={activeDoc} analysis={analysis} />
    </div>
  )
}

export default App
