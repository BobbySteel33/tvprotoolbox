import { useRef, useState } from 'react'
import { Check, Copy, Download, FileCode2, FileJson, FileText, Printer, Upload, X } from 'lucide-react'
import type { ScreenplayDocument, ScriptAnalysis } from '../types/screenplay'
import {
  downloadTextFile,
  exportToFDX,
  exportToFountain,
  exportToPlainText,
  parseFDX,
  parseFountain,
  slugifyFilename,
} from '../utils/formats'
import { normalizeLoadedDoc } from '../utils/storage'
import { createBlockId } from '../utils/screenplayEngine'

interface ExportModalProps {
  open: boolean
  doc: ScreenplayDocument
  analysis: ScriptAnalysis
  onClose: () => void
  onImportDoc: (imported: ScreenplayDocument) => void
}

export function ExportModal({
  open,
  doc,
  analysis,
  onClose,
  onImportDoc,
}: ExportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [copied, setCopied] = useState(false)
  const [importError, setImportError] = useState('')
  const [importSuccess, setImportSuccess] = useState('')

  if (!open) return null

  const handlePrintPdf = () => {
    onClose()
    setTimeout(() => {
      window.print()
    }, 120)
  }

  const handleDownloadFountain = () => {
    const content = exportToFountain(doc)
    downloadTextFile(
      slugifyFilename(doc.title, 'fountain'),
      content,
      'text/plain;charset=utf-8',
    )
  }

  const handleDownloadFdx = () => {
    const content = exportToFDX(doc, analysis.contdBlockIds)
    downloadTextFile(
      slugifyFilename(doc.title, 'fdx'),
      content,
      'application/xml;charset=utf-8',
    )
  }

  const handleDownloadJson = () => {
    const content = JSON.stringify(doc, null, 2)
    downloadTextFile(
      slugifyFilename(doc.title, 'scriptcoach.json'),
      content,
      'application/json;charset=utf-8',
    )
  }

  const handleCopyPlainText = async () => {
    const text = exportToPlainText(doc, analysis.contdBlockIds)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      downloadTextFile(slugifyFilename(doc.title, 'txt'), text, 'text/plain;charset=utf-8')
    }
  }

  const handleImportFile = async (file: File) => {
    setImportError('')
    setImportSuccess('')
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'Imported Script'
    try {
      const content = await file.text()
      const lower = file.name.toLowerCase()

      if (lower.endsWith('.json')) {
        const parsed = JSON.parse(content)
        const normalized = normalizeLoadedDoc({
          ...parsed,
          id: createBlockId(),
          updatedAt: Date.now(),
        })
        if (!normalized) {
          setImportError('This JSON file is not a valid ScriptCoach backup.')
          return
        }
        onImportDoc(normalized)
        setImportSuccess(`Imported "${normalized.title}".`)
        setTimeout(onClose, 500)
        return
      }

      if (lower.endsWith('.fdx') || content.trim().startsWith('<?xml') || content.includes('<FinalDraft')) {
        const imported = parseFDX(content, baseName)
        onImportDoc(imported)
        setImportSuccess(`Imported Final Draft script "${imported.title}".`)
        setTimeout(onClose, 500)
        return
      }

      const imported = parseFountain(content, baseName)
      onImportDoc(imported)
      setImportSuccess(`Imported "${imported.title}".`)
      setTimeout(onClose, 500)
    } catch {
      setImportError('Could not read that file. Please try a .fountain, .fdx, .txt, or .json script.')
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 id="export-modal-title">Export and import script</h2>
            <p className="modal-subtitle">
              Export industry-standard files for turn-in or open scripts from YouMeScript and Final Draft.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close export modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="export-primary-card">
            <div>
              <h3>Print or save as PDF</h3>
              <p>
                Formats your screenplay in standard 12pt Courier on US Letter paper with proper Hollywood margins. Choose "Save as PDF" in the print dialog to submit to Google Classroom or Canvas.
              </p>
            </div>
            <button
              id="print-pdf-btn"
              type="button"
              className="primary-btn"
              onClick={handlePrintPdf}
            >
              <Printer size={16} />
              <span>Print / Save PDF</span>
            </button>
          </div>

          <div className="export-list">
            <button
              id="export-fountain-btn"
              type="button"
              className="export-row"
              onClick={handleDownloadFountain}
            >
              <FileText size={17} />
              <div className="export-row-copy">
                <span className="export-row-title">Fountain (.fountain)</span>
                <span className="export-row-desc">Universal open screenplay format compatible with YouMeScript, Highland, and Beat.</span>
              </div>
              <Download size={16} className="export-row-arrow" />
            </button>

            <button
              id="export-fdx-btn"
              type="button"
              className="export-row"
              onClick={handleDownloadFdx}
            >
              <FileCode2 size={17} />
              <div className="export-row-copy">
                <span className="export-row-title">Final Draft (.fdx)</span>
                <span className="export-row-desc">Industry XML screenplay file for Final Draft, Fade In, and WriterDuet.</span>
              </div>
              <Download size={16} className="export-row-arrow" />
            </button>

            <button
              id="export-copy-text-btn"
              type="button"
              className="export-row"
              onClick={handleCopyPlainText}
            >
              {copied ? <Check size={17} /> : <Copy size={17} />}
              <div className="export-row-copy">
                <span className="export-row-title">
                  {copied ? 'Copied formatted screenplay' : 'Copy formatted text'}
                </span>
                <span className="export-row-desc">Indented plain text ready to paste into Google Docs or email.</span>
              </div>
            </button>

            <button
              id="export-json-btn"
              type="button"
              className="export-row"
              onClick={handleDownloadJson}
            >
              <FileJson size={17} />
              <div className="export-row-copy">
                <span className="export-row-title">ScriptCoach backup (.json)</span>
                <span className="export-row-desc">Preserves all script formatting, title page fields, and notes for moving devices.</span>
              </div>
              <Download size={16} className="export-row-arrow" />
            </button>
          </div>

          <div className="import-section">
            <h3 className="modal-section-heading">Import an existing script</h3>
            <input
              ref={fileInputRef}
              id="import-file-input"
              type="file"
              accept=".fountain,.fdx,.txt,.json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  void handleImportFile(file)
                  e.target.value = ''
                }
              }}
            />
            <button
              id="import-file-btn"
              type="button"
              className="secondary-btn import-trigger"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              <span>Choose .fountain, .fdx, .txt, or .json file</span>
            </button>
            {importError && <p className="status-error">{importError}</p>}
            {importSuccess && <p className="status-ok">{importSuccess}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
