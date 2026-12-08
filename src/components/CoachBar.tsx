import { Lightbulb } from 'lucide-react'
import type { BlockType, ScriptAnalysis } from '../types/screenplay'
import { BLOCK_META, BLOCK_ORDER, formatRuntime } from '../utils/screenplayEngine'

interface CoachBarProps {
  activeType: BlockType
  onSelectType: (type: BlockType) => void
  showCoachTip: boolean
  analysis: ScriptAnalysis
  activePage: number
}

export function CoachBar({
  activeType,
  onSelectType,
  showCoachTip,
  analysis,
  activePage,
}: CoachBarProps) {
  const meta = BLOCK_META[activeType]

  return (
    <footer className="coachbar" role="contentinfo" aria-label="Screenplay element bar">
      <div className="coachbar-row">
        <div className="element-switcher" role="radiogroup" aria-label="Active screenplay element">
          {BLOCK_ORDER.map((type) => {
            const item = BLOCK_META[type]
            const isActive = type === activeType
            return (
              <button
                key={type}
                id={`element-btn-${type}`}
                type="button"
                role="radio"
                aria-checked={isActive}
                className={`element-option ${isActive ? 'is-active' : ''}`}
                onClick={() => onSelectType(type)}
                title={`${item.label} (Ctrl+${item.shortcut} or Option+${item.shortcut})`}
              >
                <span>{item.shortLabel}</span>
                <kbd className="shortcut-key">{item.shortcut}</kbd>
              </button>
            )
          })}
        </div>

        <div className="coachbar-metrics" aria-label="Script metrics">
          <span>
            Page {activePage} / {analysis.totalPages}
          </span>
          <span className="metric-sep" aria-hidden="true">·</span>
          <span>{formatRuntime(analysis.estimatedSeconds)}</span>
          <span className="metric-sep" aria-hidden="true">·</span>
          <span>{analysis.totalWords} words</span>
        </div>
      </div>

      {showCoachTip && (
        <div className="coach-tip-strip" aria-live="polite">
          <Lightbulb size={15} className="coach-tip-icon" aria-hidden="true" />
          <p className="coach-tip-text">
            <strong>{meta.label}:</strong> {meta.coachTip}
          </p>
        </div>
      )}
    </footer>
  )
}
