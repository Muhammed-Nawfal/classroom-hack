import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import HtmlImageUploadTool from '../components/HtmlImageUploadTool'

export default function Learn() {
  const [templates, setTemplates] = useState([])
  const [demoCode, setDemoCode] = useState('')
  const [demoPushed, setDemoPushed] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')
  const [activeTab, setActiveTab] = useState('demo')
  const [selectedTemplateId, setSelectedTemplateId] = useState(null)
  const [practiceCode, setPracticeCode] = useState(`<!DOCTYPE html>
<html>
<head>
  <title>My Practice</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 2rem; background: #f8fafc; }
    h1 { color: #6366f1; }
  </style>
</head>
<body>
  <h1>Hello coder!</h1>
  <p>Write your HTML here and watch it update live.</p>
</body>
</html>`)
  const practiceIframeRef = useRef(null)

  const fetchTemplates = useCallback(async () => {
    const { data } = await supabase.from('templates').select('*').eq('is_live', true).order('created_at')
    setTemplates(data || [])
  }, [])

  const fetchDemo = useCallback(async () => {
    const { data } = await supabase.from('phase_control').select('*').eq('id', 1).single()
    if (data) {
      setDemoCode(data.demo_code || '')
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
        setDemoCode(payload.new.demo_code || '')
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
    doc.write(practiceCode || '')
    doc.close()
  }, [practiceCode])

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

  const selectedTemplate =
    templates.find(t => t.id === selectedTemplateId) || templates[0] || null

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ minHeight: '100vh' }}>
        {/* Header */}
        <div className="glass-panel" style={{ margin: '1rem', padding: '1.2rem 1.5rem' }}>
          <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '24px' }}>Day 1 — Learn</h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>Follow along with the teacher</p>
        </div>

        <div style={{ padding: '1rem 2rem 2rem', maxWidth: '1280px', margin: '0 auto' }}>
          {/* Section nav */}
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

          {/* Teacher demo */}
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
                  onClick={() => copyText('demo', demoCode)}
                  className="btn-muted"
                  disabled={!demoCode}
                  style={{
                    fontSize: '12px',
                    padding: '6px 12px',
                    opacity: demoCode ? 1 : 0.5,
                    cursor: demoCode ? 'pointer' : 'not-allowed',
                  }}
                >
                  {copiedKey === 'demo' ? 'Copied!' : 'Copy code'}
                </button>
              </div>

              {demoPushed && demoCode ? (
                <div style={{ display: 'flex', gap: '1rem', height: '300px' }}>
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
                    <code>{demoCode}</code>
                  </pre>
                  <iframe
                    srcDoc={demoCode}
                    style={{
                      flex: 1,
                      border: '1px solid rgba(148,163,184,0.3)',
                      borderRadius: '10px',
                      background: '#f8fafc',
                    }}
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

          {/* Practice playground */}
          {activeTab === 'practice' && (
            <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem', marginBottom: '1.2rem' }}>
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '18px', color: '#f8fafc' }}>🎮 Practice Playground</h2>
                <button
                  onClick={() => copyText('playground', practiceCode)}
                  className="btn-gradient"
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  {copiedKey === 'playground' ? 'Copied!' : 'Copy code'}
                </button>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <HtmlImageUploadTool prefix="learn-practice" title="Uploaded images" />
              </div>

              <div style={{ display: 'flex', gap: '2rem', minHeight: '500px' }}>
                <textarea
                  value={practiceCode}
                  onChange={e => setPracticeCode(e.target.value)}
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
                <iframe
                  ref={practiceIframeRef}
                  style={{
                    flex: 1,
                    border: '1px solid rgba(148,163,184,0.3)',
                    borderRadius: '10px',
                    background: '#f8fafc',
                  }}
                  sandbox="allow-scripts allow-same-origin"
                  title="Practice preview"
                />
              </div>
            </div>
          )}

          {/* Templates */}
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
                        style={{
                          textAlign: 'left',
                          justifyContent: 'flex-start',
                          padding: '10px 12px',
                          fontSize: '13px',
                        }}
                      >
                        {t.filename}
                      </button>
                    ))}
                  </div>

                  <div style={{ flex: 1 }}>
                    {selectedTemplate && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                          <h3 style={{ margin: 0, fontSize: '16px', color: '#f8fafc' }}>
                            {selectedTemplate.filename}
                          </h3>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              onClick={() => copyText(`template-${selectedTemplate.id}`, selectedTemplate.content)}
                              className="btn-muted"
                              style={{ fontSize: '12px', padding: '6px 12px' }}
                            >
                              {copiedKey === `template-${selectedTemplate.id}` ? 'Copied!' : 'Copy'}
                            </button>
                            <a
                              href={`data:text/html;charset=utf-8,${encodeURIComponent(selectedTemplate.content)}`}
                              download={selectedTemplate.filename}
                              className="btn-gradient"
                              style={{ fontSize: '13px', padding: '6px 14px' }}
                            >
                              Download
                            </a>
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
                          <code>{selectedTemplate.content}</code>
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