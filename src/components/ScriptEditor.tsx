import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, MessageSquarePlus, Plus, X } from 'lucide-react'
import type {
  AutocompleteSuggestion,
  BlockType,
  ScreenplayDocument,
  ScriptAnalysis,
  ScriptBlock,
  TitlePageData,
} from '../types/screenplay'
import {
  BLOCK_META,
  BLOCK_ORDER,
  getAutocompleteSuggestions,
  normalizeCharacterName,
} from '../utils/screenplayEngine'

interface ScriptEditorProps {
  doc: ScreenplayDocument
  analysis: ScriptAnalysis
  activeBlockId: string
  focusRequest: { blockId: string; caret?: 'start' | 'end' | number; nonce: number } | null
  highlightedCharacter: string | null
  findOpen: boolean
  onCloseFind: () => void
  onSelectBlock: (blockId: string) => void
  onUpdateBlockText: (blockId: string, nextText: string) => void
  onChangeBlockType: (blockId: string, nextType: BlockType) => void
  onTabBlock: (blockId: string, reverse: boolean) => void
  onSplitBlock: (blockId: string, beforeText: string, afterText: string) => void
  onMergeWithPrev: (blockId: string) => void
  onAppendBlock: (type: BlockType) => void
  onUpdateTitlePage: (patch: Partial<TitlePageData>) => void
  onOpenNotesForBlock: (blockId: string) => void
  onReplaceAll: (findText: string, replaceText: string) => number
}

interface BlockRowProps {
  block: ScriptBlock
  isActive: boolean
  isCharacterHighlighted: boolean
  isSearchMatch: boolean
  sceneNumber?: number
  showSceneNumbers: boolean
  boldSceneHeadings: boolean
  showContd: boolean
  noteCount: number
  suggestions: AutocompleteSuggestion[]
  selectedSuggestionIndex: number
  onSelectSuggestionIndex: (index: number) => void
  onAcceptSuggestion: (suggestion: AutocompleteSuggestion) => void
  onDismissSuggestions: () => void
  onFocusBlock: (blockId: string) => void
  onChangeText: (blockId: string, value: string, selectionStart: number) => void
  onKeyDown: (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
    block: ScriptBlock,
  ) => void
  onOpenNotes: (blockId: string) => void
  registerRef: (blockId: string, el: HTMLTextAreaElement | null) => void
}

function ScriptBlockRow({
  block,
  isActive,
  isCharacterHighlighted,
  isSearchMatch,
  sceneNumber,
  showSceneNumbers,
  boldSceneHeadings,
  showContd,
  noteCount,
  suggestions,
  selectedSuggestionIndex,
  onSelectSuggestionIndex,
  onAcceptSuggestion,
  onDismissSuggestions,
  onFocusBlock,
  onChangeText,
  onKeyDown,
  onOpenNotes,
  registerRef,
}: BlockRowProps) {
  const localRef = useRef<HTMLTextAreaElement | null>(null)

  const syncHeight = () => {
    const el = localRef.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(22, el.scrollHeight)}px`
  }

  useLayoutEffect(() => {
    syncHeight()
  }, [block.text, block.type])

  useEffect(() => {
    const onResize = () => syncHeight()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const meta = BLOCK_META[block.type]

  const isFadeIn =
    block.type === 'transition' && /^FADE\s+IN\b/i.test(block.text.trim())

  return (
    <div
      data-block-id={block.id}
      className={`script-block script-block-${block.type} ${isActive ? 'is-active' : ''} ${
        isCharacterHighlighted ? 'is-char-highlight' : ''
      } ${isSearchMatch ? 'is-search-match' : ''} ${
        block.type === 'scene' && boldSceneHeadings ? 'is-bold-scene' : ''
      } ${isFadeIn ? 'is-fade-in' : ''}`}
    >
      {block.type === 'scene' && showSceneNumbers && sceneNumber !== undefined && (
        <span className="gutter-scene-num gutter-scene-left" aria-hidden="true">
          {sceneNumber}
        </span>
      )}

      <div className="block-input-wrap">
        <textarea
          ref={(el) => {
            localRef.current = el
            registerRef(block.id, el)
          }}
          rows={1}
          value={block.text}
          placeholder={isActive ? meta.placeholder : ''}
          aria-label={`${meta.label} line`}
          spellCheck={block.type === 'action' || block.type === 'dialogue' || block.type === 'parenthetical'}
          className="block-textarea"
          style={
            block.type === 'character' && showContd
              ? { width: `${Math.max(block.text.length + 0.5, 4)}ch`, flex: '0 0 auto' }
              : undefined
          }
          onFocus={() => onFocusBlock(block.id)}
          onChange={(e) =>
            onChangeText(block.id, e.target.value, e.target.selectionStart ?? e.target.value.length)
          }
          onKeyDown={(e) => onKeyDown(e, block)}
        />
        {showContd && (
          <span className="auto-contd-tag" aria-label="Continued dialogue">
            (CONT'D)
          </span>
        )}

        {isActive && suggestions.length > 0 && (
          <div className="autocomplete-menu" role="listbox" aria-label="Screenplay suggestions">
            {suggestions.map((suggestion, idx) => (
              <button
                key={`${suggestion.label}-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === selectedSuggestionIndex}
                className={`autocomplete-item ${
                  idx === selectedSuggestionIndex ? 'is-selected' : ''
                }`}
                onMouseEnter={() => onSelectSuggestionIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onAcceptSuggestion(suggestion)
                }}
              >
                <span className="autocomplete-label">{suggestion.label}</span>
                <span className="autocomplete-detail">{suggestion.detail}</span>
              </button>
            ))}
            <div className="autocomplete-hint">
              <span>Enter or Tab to insert</span>
              <button
                type="button"
                className="autocomplete-dismiss"
                onMouseDown={(e) => {
                  e.preventDefault()
                  onDismissSuggestions()
                }}
              >
                Esc
              </button>
            </div>
          </div>
        )}
      </div>

      {block.type === 'scene' && showSceneNumbers && sceneNumber !== undefined && (
        <span className="gutter-scene-num gutter-scene-right" aria-hidden="true">
          {sceneNumber}
        </span>
      )}

      <button
        type="button"
        className={`gutter-note-btn ${noteCount > 0 ? 'has-notes' : ''}`}
        onClick={() => onOpenNotes(block.id)}
        title={noteCount > 0 ? `${noteCount} open note(s) on this line` : 'Attach note to this line'}
        aria-label={noteCount > 0 ? `View ${noteCount} note(s) on this line` : 'Add note to this line'}
      >
        <MessageSquarePlus size={14} />
        {noteCount > 0 && <span className="gutter-note-count">{noteCount}</span>}
      </button>
    </div>
  )
}

export function ScriptEditor({
  doc,
  analysis,
  activeBlockId,
  focusRequest,
  highlightedCharacter,
  findOpen,
  onCloseFind,
  onSelectBlock,
  onUpdateBlockText,
  onChangeBlockType,
  onTabBlock,
  onSplitBlock,
  onMergeWithPrev,
  onAppendBlock,
  onUpdateTitlePage,
  onOpenNotesForBlock,
  onReplaceAll,
}: ScriptEditorProps) {
  const textareaRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map())
  const pendingCaretRef = useRef<{ blockId: string; pos: number } | null>(null)
  const [dismissedForText, setDismissedForText] = useState<string | null>(null)
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0)

  const [findQuery, setFindQuery] = useState('')
  const [replaceQuery, setReplaceQuery] = useState('')
  const [findMatchIdx, setFindMatchIdx] = useState(0)
  const [replaceFeedback, setReplaceFeedback] = useState('')
  const findInputRef = useRef<HTMLInputElement | null>(null)

  const registerRef = (blockId: string, el: HTMLTextAreaElement | null) => {
    if (el) {
      textareaRefs.current.set(blockId, el)
    } else {
      textareaRefs.current.delete(blockId)
    }
  }

  const activeBlock = useMemo(
    () => doc.blocks.find((b) => b.id === activeBlockId) ?? doc.blocks[0],
    [doc.blocks, activeBlockId],
  )

  const suggestions = useMemo(() => {
    if (!activeBlock) return []
    const dismissKey = `${activeBlock.id}:${activeBlock.text}`
    if (dismissedForText === dismissKey) return []
    return getAutocompleteSuggestions(activeBlock, analysis)
  }, [activeBlock, analysis, dismissedForText])

  const clampedSuggestionIndex =
    suggestions.length > 0 ? Math.min(selectedSuggestionIndex, suggestions.length - 1) : 0

  useEffect(() => {
    if (findOpen) {
      findInputRef.current?.focus()
    }
  }, [findOpen])

  useEffect(() => {
    if (!focusRequest) return
    const el = textareaRefs.current.get(focusRequest.blockId)
    if (!el) return
    el.focus()
    const pos =
      focusRequest.caret === 'start'
        ? 0
        : focusRequest.caret === 'end' || focusRequest.caret === undefined
          ? el.value.length
          : Math.min(el.value.length, Math.max(0, focusRequest.caret))
    el.setSelectionRange(pos, pos)
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [focusRequest])

  useLayoutEffect(() => {
    if (!pendingCaretRef.current) return
    const { blockId, pos } = pendingCaretRef.current
    pendingCaretRef.current = null
    const el = textareaRefs.current.get(blockId)
    if (el && document.activeElement === el) {
      const clamped = Math.min(el.value.length, Math.max(0, pos))
      el.setSelectionRange(clamped, clamped)
    }
  }, [doc.blocks])

  const notesByBlock = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of doc.notes) {
      if (!note.resolved) {
        counts.set(note.blockId, (counts.get(note.blockId) ?? 0) + 1)
      }
    }
    return counts
  }, [doc.notes])

  const highlightedBlockIds = useMemo(() => {
    const set = new Set<string>()
    if (!highlightedCharacter) return set
    let activeSpeakerMatch = false
    for (const block of doc.blocks) {
      if (block.type === 'character') {
        activeSpeakerMatch = normalizeCharacterName(block.text) === highlightedCharacter
        if (activeSpeakerMatch) set.add(block.id)
      } else if (block.type === 'dialogue' || block.type === 'parenthetical') {
        if (activeSpeakerMatch) set.add(block.id)
      } else {
        activeSpeakerMatch = false
      }
    }
    return set
  }, [doc.blocks, highlightedCharacter])

  const searchMatches = useMemo(() => {
    const q = findQuery.trim().toLowerCase()
    if (!findOpen || !q) return []
    return doc.blocks
      .filter((b) => b.text.toLowerCase().includes(q))
      .map((b) => b.id)
  }, [doc.blocks, findOpen, findQuery])

  const searchMatchSet = useMemo(() => new Set(searchMatches), [searchMatches])

  const jumpToSearchMatch = (nextIdx: number) => {
    if (searchMatches.length === 0) return
    const wrapped = (nextIdx + searchMatches.length) % searchMatches.length
    setFindMatchIdx(wrapped)
    const targetId = searchMatches[wrapped]
    onSelectBlock(targetId)
    const el = textareaRefs.current.get(targetId)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const handleTextChange = (blockId: string, nextValue: string, caretPos: number) => {
    setDismissedForText(null)
    pendingCaretRef.current = { blockId, pos: caretPos }
    onUpdateBlockText(blockId, nextValue)
  }

  const acceptSuggestion = (block: ScriptBlock, suggestion: AutocompleteSuggestion) => {
    const nextValue =
      suggestion.mode === 'replace' ? suggestion.insertText : `${block.text}${suggestion.insertText}`
    pendingCaretRef.current = { blockId: block.id, pos: nextValue.length }
    setDismissedForText(`${block.id}:${nextValue}`)
    onUpdateBlockText(block.id, nextValue)
    const el = textareaRefs.current.get(block.id)
    if (el) {
      el.focus()
    }
  }

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
    block: ScriptBlock,
  ) => {
    const target = event.currentTarget
    const blockIdx = doc.blocks.findIndex((b) => b.id === block.id)

    if ((event.ctrlKey || event.metaKey || event.altKey) && !event.shiftKey) {
      const digitMatch = event.code.match(/^Digit([1-8])$/)
      const num = digitMatch ? Number(digitMatch[1]) : Number(event.key)
      if (num >= 1 && num <= BLOCK_ORDER.length) {
        event.preventDefault()
        onChangeBlockType(block.id, BLOCK_ORDER[num - 1])
        return
      }
    }

    if (suggestions.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSelectedSuggestionIndex((prev) => (prev + 1) % suggestions.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSelectedSuggestionIndex(
          (prev) => (prev - 1 + suggestions.length) % suggestions.length,
        )
        return
      }
      if (event.key === 'Tab' || event.key === 'Enter') {
        event.preventDefault()
        acceptSuggestion(block, suggestions[clampedSuggestionIndex] ?? suggestions[0])
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        setDismissedForText(`${block.id}:${block.text}`)
        return
      }
    }

    if (event.key === 'Tab') {
      event.preventDefault()
      onTabBlock(block.id, event.shiftKey)
      return
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      const start = target.selectionStart ?? block.text.length
      const end = target.selectionEnd ?? block.text.length
      const beforeText = block.text.slice(0, start)
      const afterText = block.text.slice(end)
      onSplitBlock(block.id, beforeText, afterText)
      return
    }

    if (
      event.key === 'Backspace' &&
      target.selectionStart === 0 &&
      target.selectionEnd === 0 &&
      blockIdx > 0
    ) {
      event.preventDefault()
      onMergeWithPrev(block.id)
      return
    }

    if (event.key === 'ArrowUp' && blockIdx > 0) {
      const start = target.selectionStart ?? 0
      const textBefore = target.value.slice(0, start)
      if (!textBefore.includes('\n') && start <= 60) {
        if (start === 0 || target.scrollHeight <= 28) {
          event.preventDefault()
          const prevBlock = doc.blocks[blockIdx - 1]
          onSelectBlock(prevBlock.id)
          const prevEl = textareaRefs.current.get(prevBlock.id)
          if (prevEl) {
            prevEl.focus()
            const len = prevEl.value.length
            prevEl.setSelectionRange(len, len)
          }
        }
      }
      return
    }

    if (event.key === 'ArrowDown' && blockIdx < doc.blocks.length - 1) {
      const end = target.selectionEnd ?? 0
      const textAfter = target.value.slice(end)
      if (!textAfter.includes('\n') && textAfter.length <= 60) {
        if (end === target.value.length || target.scrollHeight <= 28) {
          event.preventDefault()
          const nextBlock = doc.blocks[blockIdx + 1]
          onSelectBlock(nextBlock.id)
          const nextEl = textareaRefs.current.get(nextBlock.id)
          if (nextEl) {
            nextEl.focus()
            nextEl.setSelectionRange(0, 0)
          }
        }
      }
    }
  }

  return (
    <main className="editor-stage" id="editor-stage">
      {findOpen && (
        <div className="find-bar" role="search" aria-label="Find and replace in script">
          <div className="find-inputs">
            <input
              ref={findInputRef}
              id="find-query-input"
              type="text"
              value={findQuery}
              onChange={(e) => {
                setFindQuery(e.target.value)
                setFindMatchIdx(0)
                setReplaceFeedback('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  jumpToSearchMatch(findMatchIdx + (e.shiftKey ? -1 : 1))
                } else if (e.key === 'Escape') {
                  onCloseFind()
                }
              }}
              placeholder="Find text..."
              aria-label="Find text"
            />
            <input
              id="replace-query-input"
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Replace with..."
              aria-label="Replace with"
            />
          </div>
          <div className="find-actions">
            <span className="find-count">
              {findQuery.trim()
                ? `${searchMatches.length} ${searchMatches.length === 1 ? 'line' : 'lines'}`
                : 'Type to search'}
            </span>
            <button
              type="button"
              className="icon-btn"
              disabled={searchMatches.length === 0}
              onClick={() => jumpToSearchMatch(findMatchIdx - 1)}
              aria-label="Previous match"
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={searchMatches.length === 0}
              onClick={() => jumpToSearchMatch(findMatchIdx + 1)}
              aria-label="Next match"
            >
              <ChevronDown size={16} />
            </button>
            <button
              id="replace-all-btn"
              type="button"
              className="secondary-btn compact-btn"
              disabled={!findQuery.trim() || searchMatches.length === 0}
              onClick={() => {
                const count = onReplaceAll(findQuery, replaceQuery)
                setReplaceFeedback(`Replaced ${count}`)
              }}
            >
              Replace all
            </button>
            {replaceFeedback && <span className="find-feedback">{replaceFeedback}</span>}
            <button
              type="button"
              className="icon-btn"
              onClick={onCloseFind}
              aria-label="Close find bar"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <div className="paper-scroll">
        {doc.settings.showTitlePage && (
          <section className="screenplay-sheet title-page-sheet" aria-label="Title page">
            <div className="sheet-header-row">
              <span className="sheet-corner-label">Title Page</span>
            </div>

            <div className="title-page-center">
              <input
                id="tp-title"
                type="text"
                className="tp-input tp-title"
                value={doc.titlePage.title}
                onChange={(e) => onUpdateTitlePage({ title: e.target.value })}
                placeholder="UNTITLED SCREENPLAY"
                aria-label="Title page title"
              />
              <input
                id="tp-credit"
                type="text"
                className="tp-input tp-credit"
                value={doc.titlePage.credit}
                onChange={(e) => onUpdateTitlePage({ credit: e.target.value })}
                placeholder="Written by"
                aria-label="Credit line"
              />
              <input
                id="tp-author"
                type="text"
                className="tp-input tp-author"
                value={doc.titlePage.author}
                onChange={(e) => onUpdateTitlePage({ author: e.target.value })}
                placeholder="Author Name"
                aria-label="Author name"
              />
              <input
                id="tp-source"
                type="text"
                className="tp-input tp-source"
                value={doc.titlePage.source}
                onChange={(e) => onUpdateTitlePage({ source: e.target.value })}
                placeholder="Optional: Based on..."
                aria-label="Source material"
              />
            </div>

            <div className="title-page-bottom">
              <input
                id="tp-draft"
                type="text"
                className="tp-input tp-meta"
                value={doc.titlePage.draftDate}
                onChange={(e) => onUpdateTitlePage({ draftDate: e.target.value })}
                placeholder="Draft / Date"
                aria-label="Draft or date"
              />
              <textarea
                id="tp-contact"
                rows={2}
                className="tp-input tp-meta tp-contact"
                value={doc.titlePage.contact}
                onChange={(e) => onUpdateTitlePage({ contact: e.target.value })}
                placeholder="Class / Period / Contact info"
                aria-label="Contact or class info"
              />
            </div>
          </section>
        )}

        <article className="screenplay-sheet script-page-sheet" aria-label="Screenplay canvas">
          <div className="sheet-header-row">
            <span className="sheet-running-header">{doc.settings.pageHeader}</span>
            <span className="sheet-page-number">1.</span>
          </div>

          <div className="script-blocks-flow">
            {doc.blocks.map((block) => {
              const pageBreakNum = analysis.pageBreakBeforeIds.get(block.id)
              const sceneNumber = analysis.sceneNumberByBlockId.get(block.id)
              const isActive = block.id === activeBlockId
              const showContd =
                block.type === 'character' &&
                doc.settings.autoContd &&
                analysis.contdBlockIds.has(block.id)

              return (
                <div key={block.id}>
                  {pageBreakNum && (
                    <div className="page-break-marker" role="separator" aria-label={`Page ${pageBreakNum}`}>
                      <span className="page-break-line" />
                      <span className="page-break-meta">
                        {doc.settings.pageHeader ? `${doc.settings.pageHeader} · ` : ''}
                        Page {pageBreakNum}
                      </span>
                      <span className="page-break-line" />
                    </div>
                  )}

                  <ScriptBlockRow
                    block={block}
                    isActive={isActive}
                    isCharacterHighlighted={highlightedBlockIds.has(block.id)}
                    isSearchMatch={searchMatchSet.has(block.id)}
                    sceneNumber={sceneNumber}
                    showSceneNumbers={doc.settings.showSceneNumbers}
                    boldSceneHeadings={doc.settings.boldSceneHeadings}
                    showContd={showContd}
                    noteCount={notesByBlock.get(block.id) ?? 0}
                    suggestions={isActive ? suggestions : []}
                    selectedSuggestionIndex={clampedSuggestionIndex}
                    onSelectSuggestionIndex={setSelectedSuggestionIndex}
                    onAcceptSuggestion={(suggestion) => acceptSuggestion(block, suggestion)}
                    onDismissSuggestions={() =>
                      setDismissedForText(`${block.id}:${block.text}`)
                    }
                    onFocusBlock={onSelectBlock}
                    onChangeText={handleTextChange}
                    onKeyDown={handleKeyDown}
                    onOpenNotes={onOpenNotesForBlock}
                    registerRef={registerRef}
                  />
                </div>
              )
            })}
          </div>

          <div className="sheet-append-row">
            <button
              type="button"
              className="append-quick-btn"
              onClick={() => onAppendBlock('scene')}
            >
              <Plus size={14} />
              <span>New Scene</span>
            </button>
            <button
              type="button"
              className="append-quick-btn"
              onClick={() => onAppendBlock('action')}
            >
              <Plus size={14} />
              <span>Action</span>
            </button>
            <button
              type="button"
              className="append-quick-btn"
              onClick={() => onAppendBlock('character')}
            >
              <Plus size={14} />
              <span>Character</span>
            </button>
          </div>
        </article>
      </div>
    </main>
  )
}
