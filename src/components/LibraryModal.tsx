import { Copy, FileText, Plus, Trash2, X } from 'lucide-react'
import type { ScreenplayDocument, ScriptTemplate } from '../types/screenplay'
import { SCRIPT_TEMPLATES } from '../data/templates'

interface LibraryModalProps {
  open: boolean
  docs: ScreenplayDocument[]
  activeDocId: string
  onClose: () => void
  onSelectDoc: (id: string) => void
  onCreateFromTemplate: (template: ScriptTemplate) => void
  onDuplicateDoc: (id: string) => void
  onDeleteDoc: (id: string) => void
}

function formatDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts))
  } catch {
    return ''
  }
}

export function LibraryModal({
  open,
  docs,
  activeDocId,
  onClose,
  onSelectDoc,
  onCreateFromTemplate,
  onDuplicateDoc,
  onDeleteDoc,
}: LibraryModalProps) {
  if (!open) return null

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-modal-title"
      onClick={onClose}
    >
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 id="library-modal-title">Scripts and templates</h2>
            <p className="modal-subtitle">
              All scripts save automatically in this browser with no account required.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close scripts library"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body library-grid">
          <section className="library-col">
            <h3 className="modal-section-heading">Your scripts ({docs.length})</h3>
            <ul className="doc-list">
              {docs.map((doc) => {
                const isCurrent = doc.id === activeDocId
                const sceneCount = doc.blocks.filter((b) => b.type === 'scene').length
                return (
                  <li key={doc.id} className={`doc-row ${isCurrent ? 'is-current' : ''}`}>
                    <button
                      type="button"
                      className="doc-select-btn"
                      onClick={() => {
                        onSelectDoc(doc.id)
                        onClose()
                      }}
                    >
                      <FileText size={16} className="doc-icon" aria-hidden="true" />
                      <span className="doc-info">
                        <span className="doc-title">{doc.title}</span>
                        <span className="doc-meta">
                          {sceneCount} {sceneCount === 1 ? 'scene' : 'scenes'} · Updated{' '}
                          {formatDate(doc.updatedAt)}
                        </span>
                      </span>
                    </button>
                    <div className="doc-actions">
                      <button
                        type="button"
                        className="tiny-icon-btn"
                        onClick={() => onDuplicateDoc(doc.id)}
                        title="Duplicate script"
                        aria-label={`Duplicate ${doc.title}`}
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        className="tiny-icon-btn"
                        disabled={docs.length <= 1}
                        onClick={() => onDeleteDoc(doc.id)}
                        title={docs.length <= 1 ? 'Keep at least one script' : 'Delete script'}
                        aria-label={`Delete ${doc.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="library-col">
            <h3 className="modal-section-heading">Start from a template</h3>
            <div className="template-list">
              {SCRIPT_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  id={`template-btn-${template.id}`}
                  type="button"
                  className="template-row"
                  onClick={() => {
                    onCreateFromTemplate(template)
                    onClose()
                  }}
                >
                  <div className="template-row-head">
                    <span className="template-name">{template.name}</span>
                    <span className="template-cat">{template.category}</span>
                  </div>
                  <p className="template-summary">{template.summary}</p>
                  <span className="template-cta">
                    <Plus size={14} />
                    <span>Create script</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
