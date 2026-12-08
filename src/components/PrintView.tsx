import type { ScreenplayDocument, ScriptAnalysis } from '../types/screenplay'

interface PrintViewProps {
  doc: ScreenplayDocument
  analysis: ScriptAnalysis
}

export function PrintView({ doc, analysis }: PrintViewProps) {
  const tp = doc.titlePage
  const showTitlePage = doc.settings.showTitlePage

  return (
    <div className="print-only" aria-hidden="true">
      {showTitlePage && (
        <section className="print-title-page">
          <div className="print-title-center">
            <div className="print-title-main">{(tp.title || doc.title).toUpperCase()}</div>
            <div className="print-title-credit">{tp.credit || 'Written by'}</div>
            <div className="print-title-author">{tp.author || ' '}</div>
            {tp.source.trim() && <div className="print-title-source">{tp.source}</div>}
          </div>
          <div className="print-title-footer">
            <div>{tp.draftDate}</div>
            <div className="print-title-contact">{tp.contact}</div>
          </div>
        </section>
      )}

      <section className="print-script-body">
        {doc.blocks.map((block) => {
          const sceneNum = analysis.sceneNumberByBlockId.get(block.id)
          const showContd =
            block.type === 'character' &&
            doc.settings.autoContd &&
            analysis.contdBlockIds.has(block.id)

          const isFadeIn =
            block.type === 'transition' && /^FADE\s+IN\b/i.test(block.text.trim())

          return (
            <div
              key={block.id}
              className={`print-block print-block-${block.type} ${
                block.type === 'scene' && doc.settings.boldSceneHeadings ? 'is-bold' : ''
              } ${isFadeIn ? 'is-fade-in' : ''}`}
            >
              {block.type === 'scene' && doc.settings.showSceneNumbers && sceneNum && (
                <span className="print-scene-num print-scene-num-left">{sceneNum}</span>
              )}
              <span>
                {block.text || '\u00A0'}
                {showContd ? " (CONT'D)" : ''}
              </span>
              {block.type === 'scene' && doc.settings.showSceneNumbers && sceneNum && (
                <span className="print-scene-num print-scene-num-right">{sceneNum}</span>
              )}
            </div>
          )
        })}
      </section>
    </div>
  )
}
