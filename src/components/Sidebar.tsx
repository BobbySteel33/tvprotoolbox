import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Film,
  MapPin,
  MessageSquare,
  Plus,
  Trash2,
  Users,
  X,
  BarChart3,
} from 'lucide-react'
import type { ScriptAnalysis, ScriptNote } from '../types/screenplay'
import { formatEighths, formatRuntime } from '../utils/screenplayEngine'

export type SidebarTab = 'scenes' | 'characters' | 'locations' | 'stats' | 'notes'

interface SidebarProps {
  open: boolean
  activeTab: SidebarTab
  onTabChange: (tab: SidebarTab) => void
  onCloseMobile: () => void
  analysis: ScriptAnalysis
  activeBlockId: string
  highlightedCharacter: string | null
  onHighlightCharacter: (name: string | null) => void
  onJumpToBlock: (blockId: string) => void
  onMoveScene: (sceneIndex: number, direction: -1 | 1) => void
  onAddScene: () => void
  notes: ScriptNote[]
  onAddNote: (blockId: string, author: string, text: string) => void
  onToggleNoteResolved: (noteId: string) => void
  onDeleteNote: (noteId: string) => void
}

export function Sidebar({
  open,
  activeTab,
  onTabChange,
  onCloseMobile,
  analysis,
  activeBlockId,
  highlightedCharacter,
  onHighlightCharacter,
  onJumpToBlock,
  onMoveScene,
  onAddScene,
  notes,
  onAddNote,
  onToggleNoteResolved,
  onDeleteNote,
}: SidebarProps) {
  const [noteAuthor, setNoteAuthor] = useState('')
  const [noteText, setNoteText] = useState('')
  const [showResolved, setShowResolved] = useState(false)

  const unresolvedCount = notes.filter((n) => !n.resolved).length
  const visibleNotes = showResolved ? notes : notes.filter((n) => !n.resolved)

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!noteText.trim() || !activeBlockId) return
    onAddNote(activeBlockId, noteAuthor.trim() || 'Note', noteText.trim())
    setNoteText('')
  }

  return (
    <>
      {open && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        id="script-sidebar"
        className={`sidebar ${open ? 'is-open' : 'is-closed'}`}
        aria-label="Script navigator"
      >
        <div className="sidebar-head">
          <div className="sidebar-tabs" role="tablist" aria-label="Navigator sections">
            <button
              id="tab-scenes"
              type="button"
              role="tab"
              aria-selected={activeTab === 'scenes'}
              className={`sidebar-tab ${activeTab === 'scenes' ? 'is-active' : ''}`}
              onClick={() => onTabChange('scenes')}
              title="Scenes"
            >
              <Film size={15} />
              <span>Scenes</span>
            </button>
            <button
              id="tab-characters"
              type="button"
              role="tab"
              aria-selected={activeTab === 'characters'}
              className={`sidebar-tab ${activeTab === 'characters' ? 'is-active' : ''}`}
              onClick={() => onTabChange('characters')}
              title="Characters"
            >
              <Users size={15} />
              <span>Cast</span>
            </button>
            <button
              id="tab-locations"
              type="button"
              role="tab"
              aria-selected={activeTab === 'locations'}
              className={`sidebar-tab ${activeTab === 'locations' ? 'is-active' : ''}`}
              onClick={() => onTabChange('locations')}
              title="Locations"
            >
              <MapPin size={15} />
              <span>Sets</span>
            </button>
            <button
              id="tab-stats"
              type="button"
              role="tab"
              aria-selected={activeTab === 'stats'}
              className={`sidebar-tab ${activeTab === 'stats' ? 'is-active' : ''}`}
              onClick={() => onTabChange('stats')}
              title="Script stats"
            >
              <BarChart3 size={15} />
              <span>Stats</span>
            </button>
            <button
              id="tab-notes"
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              className={`sidebar-tab ${activeTab === 'notes' ? 'is-active' : ''}`}
              onClick={() => onTabChange('notes')}
              title="Notes and feedback"
            >
              <MessageSquare size={15} />
              <span>{unresolvedCount > 0 ? `Notes ${unresolvedCount}` : 'Notes'}</span>
            </button>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigator"
          >
            <X size={17} />
          </button>
        </div>

        <div className="sidebar-body">
          {activeTab === 'scenes' && (
            <div className="panel-section">
              <div className="panel-section-header">
                <h2>Scene outline ({analysis.scenes.length})</h2>
                <button
                  id="add-scene-btn"
                  type="button"
                  className="text-action-btn"
                  onClick={onAddScene}
                >
                  <Plus size={14} />
                  <span>Add scene</span>
                </button>
              </div>

              {analysis.scenes.length === 0 ? (
                <p className="panel-empty">
                  Type INT. or EXT. on any line to create your first scene heading.
                </p>
              ) : (
                <ol className="scene-list">
                  {analysis.scenes.map((scene, idx) => {
                    const matchesHighlight =
                      !highlightedCharacter || scene.characters.includes(highlightedCharacter)
                    return (
                      <li
                        key={scene.blockId}
                        className={`scene-item ${
                          scene.blockId === activeBlockId ? 'is-current' : ''
                        } ${!matchesHighlight ? 'is-dimmed' : ''}`}
                      >
                        <button
                          type="button"
                          className="scene-jump-btn"
                          onClick={() => {
                            onJumpToBlock(scene.blockId)
                            onCloseMobile()
                          }}
                        >
                          <span className="scene-num">{scene.sceneNumber}</span>
                          <span className="scene-copy">
                            <span className="scene-heading-text">{scene.heading}</span>
                            <span className="scene-meta">
                              p. {scene.pageNumber} · {formatEighths(scene.eighths)}
                              {scene.characters.length > 0
                                ? ` · ${scene.characters.length} cast`
                                : ''}
                            </span>
                          </span>
                        </button>
                        <div className="scene-reorder">
                          <button
                            type="button"
                            className="tiny-icon-btn"
                            disabled={idx === 0}
                            onClick={() => onMoveScene(idx, -1)}
                            title="Move scene up"
                            aria-label={`Move scene ${scene.sceneNumber} up`}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="tiny-icon-btn"
                            disabled={idx === analysis.scenes.length - 1}
                            onClick={() => onMoveScene(idx, 1)}
                            title="Move scene down"
                            aria-label={`Move scene ${scene.sceneNumber} down`}
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          )}

          {activeTab === 'characters' && (
            <div className="panel-section">
              <div className="panel-section-header">
                <h2>Characters ({analysis.characters.length})</h2>
                {highlightedCharacter && (
                  <button
                    type="button"
                    className="text-action-btn"
                    onClick={() => onHighlightCharacter(null)}
                  >
                    Clear filter
                  </button>
                )}
              </div>

              {analysis.characters.length === 0 ? (
                <p className="panel-empty">
                  Press Tab on an Action line to add a Character cue. Cast members appear here automatically.
                </p>
              ) : (
                <ul className="metric-list">
                  {analysis.characters.map((char) => {
                    const isSelected = highlightedCharacter === char.name
                    return (
                      <li key={char.name}>
                        <button
                          type="button"
                          className={`character-row ${isSelected ? 'is-selected' : ''}`}
                          onClick={() =>
                            onHighlightCharacter(isSelected ? null : char.name)
                          }
                        >
                          <div className="character-row-top">
                            <span className="character-name">{char.name}</span>
                            <span className="character-share">{char.sharePercent}%</span>
                          </div>
                          <div className="share-track" aria-hidden="true">
                            <div
                              className="share-fill"
                              style={{ width: `${Math.max(4, char.sharePercent)}%` }}
                            />
                          </div>
                          <div className="character-meta">
                            {char.dialogueCount} {char.dialogueCount === 1 ? 'line' : 'lines'} ·{' '}
                            {char.wordCount} words · {char.sceneNumbers.length}{' '}
                            {char.sceneNumbers.length === 1 ? 'scene' : 'scenes'}
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'locations' && (
            <div className="panel-section">
              <div className="panel-section-header">
                <h2>Locations ({analysis.locations.length})</h2>
              </div>

              {analysis.locations.length === 0 ? (
                <p className="panel-empty">
                  Scene locations from your INT. and EXT. headings are automatically indexed here for production planning.
                </p>
              ) : (
                <ul className="metric-list">
                  {analysis.locations.map((loc) => {
                    const firstScene = analysis.scenes.find(
                      (s) => s.sceneNumber === loc.sceneNumbers[0],
                    )
                    return (
                      <li key={loc.name}>
                        <button
                          type="button"
                          className="location-row"
                          onClick={() => {
                            if (firstScene) {
                              onJumpToBlock(firstScene.blockId)
                              onCloseMobile()
                            }
                          }}
                        >
                          <span className="location-name">{loc.name}</span>
                          <span className="location-meta">
                            {loc.intExtTypes.join(' / ')} · Scenes {loc.sceneNumbers.join(', ')}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="panel-section">
              <div className="panel-section-header">
                <h2>Script breakdown</h2>
              </div>

              <div className="stats-grid">
                <div className="stat-tile">
                  <span className="stat-label">Pages</span>
                  <span className="stat-value">{analysis.totalPages}</span>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Est. runtime</span>
                  <span className="stat-value">{formatRuntime(analysis.estimatedSeconds)}</span>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Scenes</span>
                  <span className="stat-value">{analysis.scenes.length}</span>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Words</span>
                  <span className="stat-value">{analysis.totalWords}</span>
                </div>
              </div>

              <div className="ratio-block">
                <div className="ratio-header">
                  <span>Action vs. dialogue balance</span>
                  <span>{analysis.dialoguePercent}% dialogue</span>
                </div>
                <div className="ratio-bar" role="img" aria-label={`${analysis.dialoguePercent}% dialogue and ${100 - analysis.dialoguePercent}% action`}>
                  <div
                    className="ratio-action"
                    style={{ width: `${100 - analysis.dialoguePercent}%` }}
                  />
                  <div
                    className="ratio-dialogue"
                    style={{ width: `${analysis.dialoguePercent}%` }}
                  />
                </div>
                <div className="ratio-legend">
                  <span>Action: {analysis.actionWords} words</span>
                  <span>Dialogue: {analysis.dialogueWords} words</span>
                </div>
              </div>

              <p className="stats-note">
                Industry rule of thumb: one properly formatted screenplay page equals roughly one minute of screen time.
              </p>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="panel-section">
              <div className="panel-section-header">
                <h2>Notes and feedback</h2>
                {notes.some((n) => n.resolved) && (
                  <button
                    type="button"
                    className="text-action-btn"
                    onClick={() => setShowResolved((prev) => !prev)}
                  >
                    {showResolved ? 'Hide resolved' : 'Show resolved'}
                  </button>
                )}
              </div>

              <form className="note-composer" onSubmit={handleSubmitNote}>
                <input
                  id="note-author-input"
                  type="text"
                  value={noteAuthor}
                  onChange={(e) => setNoteAuthor(e.target.value)}
                  placeholder="Your name (e.g. Teacher or Peer)"
                  aria-label="Note author"
                />
                <textarea
                  id="note-text-input"
                  rows={2}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add a note attached to the currently selected line..."
                  aria-label="Note text"
                />
                <button
                  id="add-note-submit"
                  type="submit"
                  className="secondary-btn"
                  disabled={!noteText.trim()}
                >
                  Attach note to active line
                </button>
              </form>

              {visibleNotes.length === 0 ? (
                <p className="panel-empty">
                  No open notes yet. Select any line in the script and attach revision notes or teacher feedback.
                </p>
              ) : (
                <ul className="notes-list">
                  {visibleNotes.map((note) => (
                    <li
                      key={note.id}
                      className={`note-item ${note.resolved ? 'is-resolved' : ''}`}
                    >
                      <div className="note-item-head">
                        <button
                          type="button"
                          className="note-author-jump"
                          onClick={() => {
                            onJumpToBlock(note.blockId)
                            onCloseMobile()
                          }}
                        >
                          {note.author}
                        </button>
                        <div className="note-item-actions">
                          <button
                            type="button"
                            className="tiny-icon-btn"
                            onClick={() => onToggleNoteResolved(note.id)}
                            title={note.resolved ? 'Reopen note' : 'Resolve note'}
                            aria-label={note.resolved ? 'Reopen note' : 'Resolve note'}
                          >
                            <Check size={13} />
                          </button>
                          <button
                            type="button"
                            className="tiny-icon-btn"
                            onClick={() => onDeleteNote(note.id)}
                            title="Delete note"
                            aria-label="Delete note"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <p className="note-body">{note.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
