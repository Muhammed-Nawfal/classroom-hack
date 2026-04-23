import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import HtmlImageUploadTool from '../components/HtmlImageUploadTool'
import { buildPreviewDocument } from '../utils/htmlCssProject'

const STARTER_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>My Practice</title>
</head>
<body>
  <h1>Hello coder!</h1>
  <p>Write your HTML here and watch it update live.</p>
</body>
</html>`

const STARTER_CSS = `body { font-family: Arial, sans-serif; padding: 2rem; background: #f8fafc; }
h1 { color: #6366f1; }`

export default function Learn() {
  const [templates, setTemplates] = useState([])
  const [demoHtml, setDemoHtml] = useState('')
  const [demoCss, setDemoCss] = useState('')
  const [demoPushed, setDemoPushed] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')
  const [activeTab, setActiveTab] = useState('demo')
  const [selectedTemplateId, setSelectedTemplateId] = useState(null)
  const [demoCodeTab, setDemoCodeTab] = useState('html')
  const [practiceEditorTab, setPracticeEditorTab] = useState('html')
  const [templateCodeTab, setTemplateCodeTab] = useState('html')
  const [practiceHtml, setPracticeHtml] = useState(STARTER_HTML)
  const [practiceCss, setPracticeCss] = useState(STARTER_CSS)

  const practiceIframeRef = useRef(null)
  const htmlFileInputRef = useRef(null)
  const cssFileInputRef = useRef(null)

  const fetchTemplates = useCallback(async () => {
    const { data } = await supabase.from('templates').select('*').eq('is_live', true).order('created_at')
    setTemplates(data || [])
  }, [])

  const fetchDemo = useCallback(async () => {
    const { data } = await supabase.from('phase_control').select('*').eq('id', 1).single()
    if (data) {
      setDemoHtml(data.demo_html || data.demo_code || '')
      setDemoCss(data.demo_css || '')
      setDemoPushed(data.demo_pushed || false)
    }
  }, [])

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      fetchTemplates()
      fetchDemo()
    }, 0)

    const templateSub = supabase
      .channel('templates-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'templates' }, () => {
        fetchTemplates()
      })
      .subscribe()

    const demoSub = supabase
      .channel('phase-control')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'phase_control' }, payload => {
        setDemoHtml(payload.new.demo_html || payload.new.demo_code || '')
        setDemoCss(payload.new.demo_css || '')
        setDemoPushed(payload.new.demo_pushed || false)
      })
      .subscribe()

    return () => {
      window.clearTimeout(initialLoadTimer)
      supabase.removeChannel(templateSub)
      supabase.removeChannel(demoSub)
    }
  }, [fetchTemplates, fetchDemo])

  useEffect(() => {
    const iframe = practiceIframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    doc.open()
    doc.write(buildPreviewDocument(practiceHtml, practiceCss))
    doc.close()
  }, [practiceHtml, practiceCss])

  useEffect(() => {
    if (templates.length > 0 && !selectedTemplateId) {
      setSelectedTemplateId(templates[0].id)
    }
  }, [templates, selectedTemplateId])

  async function copyText(key, text) {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(''), 1200)
    } catch {
      setCopiedKey('')
    }
  }

  async function importPracticeFile(kind, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const text = await file.text()

    if (kind === 'html') {
      setPracticeHtml(text)
      setPracticeEditorTab('html')
    } else {
      setPracticeCss(text)
      setPracticeEditorTab('css')
    }
  }

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId) || templates[0] || null
  const selectedTemplateHtml = selectedTemplate?.html_content || selectedTemplate?.content || ''
  const selectedTemplateCss = selectedTemplate?.css_content || ''

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ minHeight: '100vh' }}>
        <div className="glass-panel" style={{ margin: '1rem', padding: '1.2rem 1.5rem' }}>
          <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '24px' }}>Day 1 — Learn</h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>Follow along with the teacher</p>
        </div>

        <div style={{ padding: '1rem 2rem 2rem', maxWidth: '1280px', margin: '0 auto' }}>
          <div
            className="glass-panel"
            style={{
              position: 'sticky',
              top: '12px',
              zIndex: 20,
              marginBottom: '1rem',
              padding: '0.75rem',
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            {[
              { key: 'demo', label: "Teacher's Demo" },
              { key: 'practice', label: 'Practice Playground' },
              { key: 'templates', label: `Templates${templates.length ? ` (${templates.length})` : ''}` },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={activeTab === tab.key ? 'btn-gradient' : 'btn-muted'}
                style={{ fontSize: '13px', padding: '8px 14px' }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'demo' && (
            <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem', marginBottom: '1.2rem' }}>
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '18px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  🖥️ Teacher&apos;s Demo
                  {demoPushed && (
                    <span
                      style={{
                        fontSize: '12px',
                        background: 'rgba(34,197,94,0.15)',
                        color: '#4ade80',
                        padding: '2px 8px',
                        borderRadius: '99px',
                        border: '1px solid rgba(34,197,94,0.35)',
                      }}
                    >
                      LIVE
                    </span>
                  )}
                </h2>

                <button
                  onClick={() =>
                    copyText(
                      demoCodeTab === 'html' ? 'demo-html' : 'demo-css',
                      demoCodeTab === 'html' ? demoHtml : demoCss
                    )
                  }
                  className="btn-muted"
                  disabled={!(demoCodeTab === 'html' ? demoHtml : demoCss)}
                  style={{
                    fontSize: '12px',
                    padding: '6px 12px',
                    opacity: (demoCodeTab === 'html' ? demoHtml : demoCss) ? 1 : 0.5,
                  }}
                >
                  {copiedKey === (demoCodeTab === 'html' ? 'demo-html' : 'demo-css')
                    ? 'Copied!'
                    : `Copy ${demoCodeTab.toUpperCase()}`}
                </button>
              </div>

              {demoPushed && (demoHtml || demoCss) ? (
                <div style={{ display: 'flex', gap: '1rem', height: '420px' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <button
                        onClick={() => setDemoCodeTab('html')}
                        className={demoCodeTab === 'html' ? 'btn-gradient' : 'btn-muted'}
                        style={{ fontSize: '12px', padding: '6px 12px' }}
                      >
                        HTML
                      </button>
                      <button
                        onClick={() => setDemoCodeTab('css')}
                        className={demoCodeTab === 'css' ? 'btn-gradient' : 'btn-muted'}
                        style={{ fontSize: '12px', padding: '6px 12px' }}
                      >
                        CSS
                      </button>
                    </div>

                    <pre
                      style={{
                        flex: 1,
                        background: '#0f172a',
                        color: '#e2e8f0',
                        padding: '1rem',
                        borderRadius: '10px',
                        border: '1px solid rgba(148,163,184,0.28)',
                        overflow: 'auto',
                        fontSize: '13px',
                        margin: 0,
                      }}
                    >
                      <code>{demoCodeTab === 'html' ? demoHtml : demoCss || '/* No CSS pushed yet */'}</code>
                    </pre>
                  </div>

                  <iframe
                    srcDoc={buildPreviewDocument(demoHtml, demoCss)}
                    style={{ flex: 1, border: '1px solid rgba(148,163,184,0.3)', borderRadius: '10px', background: '#f8fafc' }}
                    sandbox="allow-scripts allow-same-origin"
                    title="Demo preview"
                  />
                </div>
              ) : (
                <p style={{ color: '#94a3b8', margin: 0 }}>
                  The code I write in the class will appear here after i push it.
                </p>
              )}
            </div>
          )}

          {activeTab === 'practice' && (
            <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem', marginBottom: '1.2rem' }}>
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '18px', color: '#f8fafc' }}>🎮 Practice Playground</h2>
                <button
                  onClick={() =>
                    copyText(
                      practiceEditorTab === 'html' ? 'playground-html' : 'playground-css',
                      practiceEditorTab === 'html' ? practiceHtml : practiceCss
                    )
                  }
                  className="btn-gradient"
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  {copiedKey === (practiceEditorTab === 'html' ? 'playground-html' : 'playground-css')
                    ? 'Copied!'
                    : `Copy ${practiceEditorTab.toUpperCase()}`}
                </button>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button type="button" onClick={() => htmlFileInputRef.current?.click()} className="btn-muted">
                    Import HTML
                  </button>
                  <input
                    ref={htmlFileInputRef}
                    type="file"
                    accept=".html,.htm,text/html"
                    onChange={e => importPracticeFile('html', e)}
                    style={{ display: 'none' }}
                  />

                  <button type="button" onClick={() => cssFileInputRef.current?.click()} className="btn-muted">
                    Import CSS
                  </button>
                  <input
                    ref={cssFileInputRef}
                    type="file"
                    accept=".css,text/css"
                    onChange={e => importPracticeFile('css', e)}
                    style={{ display: 'none' }}
                  />
                </div>

                <HtmlImageUploadTool prefix="learn-practice" title="Uploaded images" />
              </div>

              <div style={{ display: 'flex', gap: '2rem', minHeight: '500px' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                    <button
                      onClick={() => setPracticeEditorTab('html')}
                      className={practiceEditorTab === 'html' ? 'btn-gradient' : 'btn-muted'}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      HTML
                    </button>
                    <button
                      onClick={() => setPracticeEditorTab('css')}
                      className={practiceEditorTab === 'css' ? 'btn-gradient' : 'btn-muted'}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      CSS
                    </button>
                  </div>

                  <textarea
                    value={practiceEditorTab === 'html' ? practiceHtml : practiceCss}
                    onChange={e =>
                      practiceEditorTab === 'html'
                        ? setPracticeHtml(e.target.value)
                        : setPracticeCss(e.target.value)
                    }
                    style={{
                      flex: 1,
                      background: '#0f172a',
                      color: '#e2e8f0',
                      border: '1px solid rgba(148,163,184,0.3)',
                      borderRadius: '10px',
                      padding: '1rem',
                      fontSize: '13px',
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                      resize: 'vertical',
                      minHeight: '500px',
                    }}
                  />
                </div>

                <iframe
                  ref={practiceIframeRef}
                  style={{ flex: 1, border: '1px solid rgba(148,163,184,0.3)', borderRadius: '10px', background: '#f8fafc' }}
                  sandbox="allow-scripts allow-same-origin"
                  title="Practice preview"
                />
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2 style={{ fontSize: '18px', color: '#f8fafc', margin: 0 }}>📄 Templates</h2>
                <span style={{ color: '#94a3b8', fontSize: '13px' }}>
                  {templates.length} template{templates.length === 1 ? '' : 's'}
                </span>
              </div>

              {templates.length === 0 ? (
                <p style={{ color: '#94a3b8', margin: 0 }}>
                  Template files that I upload in the class will appear here.
                </p>
              ) : (
                <div style={{ display: 'flex', gap: '1rem', minHeight: '520px' }}>
                  <div style={{ width: '260px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {templates.map(t => (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTemplateId(t.id)}
                        className={selectedTemplate?.id === t.id ? 'btn-gradient' : 'btn-muted'}
                        style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '10px 12px', fontSize: '13px' }}
                      >
                        {t.filename}
                      </button>
                    ))}
                  </div>

                  <div style={{ flex: 1 }}>
                    {selectedTemplate && (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '1rem',
                            gap: '10px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <h3 style={{ margin: 0, fontSize: '16px', color: '#f8fafc' }}>
                            {selectedTemplate.filename}
                          </h3>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => setTemplateCodeTab('html')}
                              className={templateCodeTab === 'html' ? 'btn-gradient' : 'btn-muted'}
                              style={{ fontSize: '12px', padding: '6px 12px' }}
                            >
                              HTML
                            </button>
                            <button
                              onClick={() => setTemplateCodeTab('css')}
                              className={templateCodeTab === 'css' ? 'btn-gradient' : 'btn-muted'}
                              style={{ fontSize: '12px', padding: '6px 12px' }}
                            >
                              CSS
                            </button>

                            <button
                              onClick={() =>
                                copyText(
                                  `template-${selectedTemplate.id}-${templateCodeTab}`,
                                  templateCodeTab === 'html' ? selectedTemplateHtml : selectedTemplateCss
                                )
                              }
                              className="btn-muted"
                              style={{ fontSize: '12px', padding: '6px 12px' }}
                            >
                              {copiedKey === `template-${selectedTemplate.id}-${templateCodeTab}` ? 'Copied!' : 'Copy'}
                            </button>

                            {templateCodeTab === 'html' ? (
                              <a
                                href={`data:text/html;charset=utf-8,${encodeURIComponent(selectedTemplateHtml)}`}
                                download={`${selectedTemplate.filename || 'template'}.html`}
                                className="btn-gradient"
                                style={{ fontSize: '13px', padding: '6px 14px' }}
                              >
                                Download HTML
                              </a>
                            ) : (
                              <a
                                href={`data:text/css;charset=utf-8,${encodeURIComponent(selectedTemplateCss)}`}
                                download={`${selectedTemplate.filename || 'template'}.css`}
                                className="btn-gradient"
                                style={{ fontSize: '13px', padding: '6px 14px' }}
                              >
                                Download CSS
                              </a>
                            )}
                          </div>
                        </div>

                        <pre
                          style={{
                            background: '#0f172a',
                            color: '#e2e8f0',
                            padding: '1rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(148,163,184,0.22)',
                            overflow: 'auto',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            fontSize: '13px',
                            margin: 0,
                            minHeight: '440px',
                          }}
                        >
                          <code>{templateCodeTab === 'html' ? selectedTemplateHtml : selectedTemplateCss || '/* No CSS for this template */'}</code>
                        </pre>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}