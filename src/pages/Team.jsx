import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import { supabase } from '../supabase'
import HtmlImageUploadTool from '../components/HtmlImageUploadTool'

const TEAMS = {
  1: { name: 'Team Blue', color: '#2563eb', gradient: 'linear-gradient(120deg, #2563eb, #06b6d4)' },
  2: { name: 'Team Green', color: '#16a34a', gradient: 'linear-gradient(120deg, #16a34a, #06b6d4)' },
  3: { name: 'Team Amber', color: '#d97706', gradient: 'linear-gradient(120deg, #f59e0b, #fb7185)' },
  4: { name: 'Team Coral', color: '#e11d48', gradient: 'linear-gradient(120deg, #e11d48, #8b5cf6)' },
}

const STARTER = `<!DOCTYPE html>
<html>
<head>
  <title>Our Page</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
    header { background: #333; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .card { background: white; border-radius: 8px; padding: 16px; margin: 10px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    h1 { margin: 0 0 8px; }
    h2 { color: #333; }
  </style>
</head>
<body>
  <header>
    <h1>Our Page Title</h1>
    <p>A short description of what this page is about</p>
  </header>
  <div class="content">
    <div class="card">
      <h2>Section 1</h2>
      <p>Write something interesting here.</p>
    </div>
    <div class="card">
      <h2>Section 2</h2>
      <p>Add more content here.</p>
    </div>
  </div>
</body>
</html>`

export default function Team() {
  const { id } = useParams()
  const location = useLocation()
  const teamId = parseInt(id)
  const team = TEAMS[teamId]
  const previewOnly = new URLSearchParams(location.search).get('view') === 'preview'
  const [code, setCode] = useState(STARTER)
  const [templates, setTemplates] = useState([])
  const [showSidebar, setShowSidebar] = useState(true)
  const [showPreview, setShowPreview] = useState(true)
  const [saved, setSaved] = useState(true)
  const [leftPaneWidth, setLeftPaneWidth] = useState(50)
  const [resizing, setResizing] = useState(false)
  const saveTimer = useRef(null)
  const splitContainerRef = useRef(null)
  const previewIframeRef = useRef(null)

  const loadCode = useCallback(async () => {
    const { data } = await supabase.from('team_code').select('code').eq('id', teamId).single()
    if (data?.code) setCode(data.code)
  }, [teamId])

  const fetchTemplates = useCallback(async () => {
    const { data } = await supabase.from('templates').select('*').eq('is_live', true).order('created_at')
    setTemplates(data || [])
  }, [])

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      loadCode()
      fetchTemplates()
    }, 0)

    const templateSub = supabase
      .channel('templates-team')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'templates' }, () => {
        fetchTemplates()
      })
      .subscribe()

    return () => {
      window.clearTimeout(initialLoadTimer)
      supabase.removeChannel(templateSub)
    }
  }, [fetchTemplates, loadCode])

  function handleCodeChange(val) {
    setCode(val || '')
    setSaved(false)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      await supabase.from('team_code').update({ code: val, updated_at: new Date().toISOString() }).eq('id', teamId)
      setSaved(true)
    }, 2000)
  }

  function downloadCode() {
    const blob = new Blob([code], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${team.name.replace(' ', '-').toLowerCase()}.html`
    a.click()
  }

  function openLiveFullView() {
    window.open(`/team/${teamId}?view=preview`, `team-live-${teamId}`, 'popup=yes,width=1400,height=860,resizable=yes,scrollbars=yes')
  }

  useEffect(() => {
    if (!resizing) return undefined

    function onMove(e) {
      if (!splitContainerRef.current) return
      const rect = splitContainerRef.current.getBoundingClientRect()
      const nextWidth = ((e.clientX - rect.left) / rect.width) * 100
      if (nextWidth >= 25 && nextWidth <= 75) {
        setLeftPaneWidth(nextWidth)
      }
    }

    function onUp() {
      setResizing(false)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [resizing])

  useEffect(() => {
    const iframe = previewIframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    doc.open()
    doc.write(code || '')
    doc.close()
  }, [code])

  if (!team) return <div className="game-bg content-layer" style={{ padding: '2rem' }}>Team not found</div>

  return (
    <div className="game-bg" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div className="content-layer" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div className="glass-panel" style={{ background: team.gradient, borderRadius: '0 0 16px 16px', padding: '12px 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, color: 'white', fontSize: '18px' }}>{team.name}</h1>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: '12px' }}>
            Hackathon workspace · {saved ? '✓ Saved' : 'Saving...'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {!previewOnly && (
            <button onClick={() => setShowPreview(prev => !prev)} className="btn-muted" style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.45)' }}>
              {showPreview ? 'Hide Live View' : 'Show Live View'}
            </button>
          )}
          <button onClick={openLiveFullView} className="btn-muted" style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.45)' }}>
            Live View Full Screen
          </button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '1rem' }}>
        {/* Sidebar */}
        {showSidebar && !previewOnly && (
          <div className="glass-panel" style={{ width: '220px', padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', marginRight: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <p style={{ color: '#94a3b8', fontSize: '12px', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tools</p>
              <button
                onClick={() => setShowSidebar(false)}
                aria-label="Hide tools"
                className="btn-muted"
                style={{ width: '28px', height: '28px', minWidth: '28px', padding: 0, lineHeight: 1, fontSize: '18px' }}
              >
                ×
              </button>
            </div>

            <button
              onClick={() => { setCode(STARTER); setSaved(false) }}
              className="btn-gradient"
              style={{ textAlign: 'left', justifyContent: 'flex-start' }}
            >
              ↓ Starter template
            </button>

            <HtmlImageUploadTool prefix={`team-${teamId}`} title="Uploaded images" />

            {templates.length > 0 && (
              <div style={{ marginTop: '4px' }}>
                <details style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(148,163,184,0.25)', borderRadius: '8px', padding: '6px 8px' }}>
                  <summary style={{ cursor: 'pointer', color: '#e2e8f0', fontSize: '12px', fontWeight: 700, outline: 'none', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    References
                  </summary>
                  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {templates.map(t => (
                      <a
                        key={t.id}
                        href={`data:text/html;charset=utf-8,${encodeURIComponent(t.content)}`}
                        download={t.filename}
                        className="btn-muted"
                        style={{ display: 'block', fontSize: '11px', textAlign: 'left' }}
                      >
                        ↓ {t.filename}
                      </a>
                    ))}
                  </div>
                </details>
              </div>
            )}

            <button
              onClick={downloadCode}
              className="btn-gradient"
              style={{ textAlign: 'left', justifyContent: 'flex-start', marginTop: 'auto' }}
            >
              ↓ My current code
            </button>
          </div>
        )}
        {!showSidebar && !previewOnly && (
          <button
            onClick={() => setShowSidebar(true)}
            aria-label="Show tools"
            className="btn-muted"
            style={{ width: '34px', minWidth: '34px', marginRight: '0.8rem', alignSelf: 'stretch', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', background: 'rgba(15,23,42,0.75)' }}
          >
            ☰
          </button>
        )}

        <div ref={splitContainerRef} style={{ flex: 1, display: 'flex', overflow: 'hidden', gap: 0, position: 'relative' }}>
          {!previewOnly && (
            <div
              className="glass-panel"
              style={{
                width: showPreview ? `${leftPaneWidth}%` : '100%',
                borderTopRightRadius: showPreview ? 0 : '16px',
                borderBottomRightRadius: showPreview ? 0 : '16px',
                overflow: 'hidden',
                transition: resizing ? 'none' : 'width 0.25s ease, border-radius 0.25s ease',
              }}
            >
              <Editor
                height="100%"
                defaultLanguage="html"
                value={code}
                onChange={handleCodeChange}
                theme="vs-dark"
                options={{ fontSize: 14, minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false }}
              />
            </div>
          )}

          {!previewOnly && showPreview && (
            <div
              onMouseDown={() => setResizing(true)}
              style={{
                width: '10px',
                cursor: 'col-resize',
                background: 'linear-gradient(180deg, rgba(99,102,241,0.55), rgba(6,182,212,0.55))',
                boxShadow: '0 0 16px rgba(99,102,241,0.35)',
              }}
            />
          )}

          {(showPreview || previewOnly) && (
            <div
              className="glass-panel"
              style={{
                flex: 1,
                background: '#f8fafc',
                borderTopLeftRadius: previewOnly ? '16px' : 0,
                borderBottomLeftRadius: previewOnly ? '16px' : 0,
                overflow: 'hidden',
                transition: resizing ? 'none' : 'flex 0.25s ease, border-radius 0.25s ease',
              }}
            >
              <iframe
                ref={previewIframeRef}
                style={{ width: '100%', height: '100%', border: 'none', pointerEvents: resizing ? 'none' : 'auto' }}
                sandbox="allow-scripts allow-same-origin"
                title="Live preview"
              />
            </div>
          )}

          {resizing && (
            <div
              onMouseMove={e => {
                if (!splitContainerRef.current) return
                const rect = splitContainerRef.current.getBoundingClientRect()
                const nextWidth = ((e.clientX - rect.left) / rect.width) * 100
                if (nextWidth >= 25 && nextWidth <= 75) {
                  setLeftPaneWidth(nextWidth)
                }
              }}
              onMouseUp={() => setResizing(false)}
              style={{
                position: 'absolute',
                inset: 0,
                cursor: 'col-resize',
                zIndex: 20,
                background: 'transparent',
              }}
            />
          )}
        </div>
      </div>
      </div>
    </div>
  )
}