import { useEffect, useRef, useState } from 'react'
import {
  Download,
  FolderOpen,
  Moon,
  PanelLeft,
  Redo2,
  Search,
  SlidersHorizontal,
  Sun,
  Undo2,
} from 'lucide-react'
import type { ScriptSettings } from '../types/screenplay'

interface TopBarProps {
  title: string
  onTitleChange: (title: string) => void
  saveStatus: 'saved' | 'saving'
  sidebarOpen: boolean
  onToggleSidebar: () => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  findOpen: boolean
  onToggleFind: () => void
  settings: ScriptSettings
  onUpdateSettings: (patch: Partial<ScriptSettings>) => void
  onOpenLibrary: () => void
  onOpenExport: () => void
}

export function TopBar({
  title,
  onTitleChange,
  saveStatus,
  sidebarOpen,
  onToggleSidebar,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  findOpen,
  onToggleFind,
  settings,
  onUpdateSettings,
  onOpenLibrary,
  onOpenExport,
}: TopBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsRef = useRef<HTMLDivElement | null>(null)
  const inToolboxHub =
    typeof window !== 'undefined' && /\/script-coach(\/|$)/i.test(window.location.pathname)

  useEffect(() => {
    if (!settingsOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setSettingsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [settingsOpen])

  return (
    <header className="topbar" role="banner">
      <div className="topbar-left">
        <button
          id="toggle-sidebar-btn"
          type="button"
          className={`icon-btn ${sidebarOpen ? 'is-active' : ''}`}
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide navigator panel' : 'Show navigator panel'}
          aria-label={sidebarOpen ? 'Hide navigator panel' : 'Show navigator panel'}
        >
          <PanelLeft size={18} />
        </button>

        <div className="brand-lockup">
          {inToolboxHub && (
            <a
              href="../"
              className="toolbox-back-link"
              title="Back to TV Pro Toolbox"
            >
              Toolbox
            </a>
          )}
          <svg
            className="brand-mark"
            width="24"
            height="24"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="7" fill="currentColor" />
            <path d="M8 9h16v3H8zm0 5h16v10H8z" fill="#ffffff" />
            <path
              d="M11 17.5h10M11 20.5h7"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
          <span className="brand-wordmark">ScriptCoach</span>
        </div>

        <span className="topbar-divider" aria-hidden="true" />

        <div className="title-field-wrap">
          <input
            id="script-title-input"
            type="text"
            className="script-title-input"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="Screenplay title"
            placeholder="Untitled Screenplay"
          />
          <span className="save-status" aria-live="polite">
            {saveStatus === 'saving' ? 'Saving...' : 'Saved'}
          </span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-group hide-mobile">
          <button
            id="undo-btn"
            type="button"
            className="icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={17} />
          </button>
          <button
            id="redo-btn"
            type="button"
            className="icon-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 size={17} />
          </button>
          <button
            id="find-btn"
            type="button"
            className={`icon-btn ${findOpen ? 'is-active' : ''}`}
            onClick={onToggleFind}
            title="Find and replace (Ctrl+F)"
            aria-label="Find and replace"
          >
            <Search size={17} />
          </button>
        </div>

        <button
          id="open-library-btn"
          type="button"
          className="ghost-btn"
          onClick={onOpenLibrary}
          title="Scripts and starter templates"
        >
          <FolderOpen size={16} />
          <span className="btn-label">Scripts</span>
        </button>

        <div className="settings-anchor" ref={settingsRef}>
          <button
            id="script-options-btn"
            type="button"
            className={`ghost-btn ${settingsOpen ? 'is-active' : ''}`}
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-expanded={settingsOpen}
            aria-haspopup="dialog"
            title="Formatting and page options"
          >
            <SlidersHorizontal size={16} />
            <span className="btn-label hide-tablet">Options</span>
          </button>

          {settingsOpen && (
            <div className="options-popover" role="dialog" aria-label="Formatting options">
              <div className="popover-section-title">Page and formatting</div>
              <label className="option-toggle">
                <span>Show title page</span>
                <input
                  id="opt-title-page"
                  type="checkbox"
                  checked={settings.showTitlePage}
                  onChange={(e) => onUpdateSettings({ showTitlePage: e.target.checked })}
                />
              </label>
              <label className="option-toggle">
                <span>Show scene numbers</span>
                <input
                  id="opt-scene-numbers"
                  type="checkbox"
                  checked={settings.showSceneNumbers}
                  onChange={(e) => onUpdateSettings({ showSceneNumbers: e.target.checked })}
                />
              </label>
              <label className="option-toggle">
                <span>Bold scene headings</span>
                <input
                  id="opt-bold-scenes"
                  type="checkbox"
                  checked={settings.boldSceneHeadings}
                  onChange={(e) => onUpdateSettings({ boldSceneHeadings: e.target.checked })}
                />
              </label>
              <label className="option-toggle">
                <span>Auto add (CONT'D)</span>
                <input
                  id="opt-auto-contd"
                  type="checkbox"
                  checked={settings.autoContd}
                  onChange={(e) => onUpdateSettings({ autoContd: e.target.checked })}
                />
              </label>
              <label className="option-toggle">
                <span>Auto-capitalize cues</span>
                <input
                  id="opt-auto-caps"
                  type="checkbox"
                  checked={settings.autoCaps}
                  onChange={(e) => onUpdateSettings({ autoCaps: e.target.checked })}
                />
              </label>
              <label className="option-toggle">
                <span>Show formatting coach bar</span>
                <input
                  id="opt-coach-bar"
                  type="checkbox"
                  checked={settings.showCoachBar}
                  onChange={(e) => onUpdateSettings({ showCoachBar: e.target.checked })}
                />
              </label>

              <div className="popover-field">
                <label htmlFor="opt-page-header">Running page header</label>
                <input
                  id="opt-page-header"
                  type="text"
                  value={settings.pageHeader}
                  onChange={(e) => onUpdateSettings({ pageHeader: e.target.value })}
                  placeholder="Optional (e.g. Draft 1)"
                />
              </div>

              <div className="popover-divider" />

              <button
                id="opt-dark-desk"
                type="button"
                className="popover-action-btn"
                onClick={() => onUpdateSettings({ darkDesk: !settings.darkDesk })}
              >
                {settings.darkDesk ? <Sun size={15} /> : <Moon size={15} />}
                <span>{settings.darkDesk ? 'Switch to light studio desk' : 'Switch to dark focus desk'}</span>
              </button>
            </div>
          )}
        </div>

        <button
          id="open-export-btn"
          type="button"
          className="primary-btn"
          onClick={onOpenExport}
        >
          <Download size={16} />
          <span>Export / PDF</span>
        </button>
      </div>
    </header>
  )
}
