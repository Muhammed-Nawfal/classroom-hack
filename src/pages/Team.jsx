import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import { supabase } from '../supabase'
import HtmlImageUploadTool from '../components/HtmlImageUploadTool'
import { useAuth } from '../auth/useAuth'
import { buildPreviewDocument, downloadProjectZip } from '../utils/htmlCssProject'

const TEAMS = {
  1: { name: 'Team Sigma', color: '#2563eb', gradient: 'linear-gradient(120deg, #2563eb, #06b6d4)' },
  2: { name: 'Team Glitch', color: '#16a34a', gradient: 'linear-gradient(120deg, #16a34a, #06b6d4)' },
  3: { name: 'Team Goated', color: '#d97706', gradient: 'linear-gradient(120deg, #f59e0b, #fb7185)' },
  4: { name: 'Team Void', color: '#e11d48', gradient: 'linear-gradient(120deg, #e11d48, #8b5cf6)' },
  5: { name: 'Team Rizzler', color: '#7c3aed', gradient: 'linear-gradient(120deg, #7c3aed, #c084fc)' },
  6: { name: 'Team Chaos', color: '#dc2626', gradient: 'linear-gradient(120deg, #dc2626, #fb7185)' },
  7: { name: 'Team Shadow', color: '#334155', gradient: 'linear-gradient(120deg, #334155, #64748b)' },
  8: { name: 'Team Stealth', color: '#0f766e', gradient: 'linear-gradient(120deg, #0f766e, #14b8a6)' },
  9: { name: 'Team Flux', color: '#9333ea', gradient: 'linear-gradient(120deg, #9333ea, #06b6d4)' },
  10: { name: 'Team Static', color: '#0891b2', gradient: 'linear-gradient(120deg, #0891b2, #60a5fa)' },
}

const STARTER_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Our Page</title>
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

const STARTER_CSS = `body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
header { background: #333; color: white; padding: 20px; text-align: center; }
.content { padding: 20px; }
.card { background: white; border-radius: 8px; padding: 16px; margin: 10px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
h1 { margin: 0 0 8px; }
h2 { color: #333; }`

export default function Team() {
  const { id } = useParams()
  const location = useLocation()
  const { user } = useAuth()
  const teamId = parseInt(id)
  const team = TEAMS[teamId]
  const previewOnly = new URLSearchParams(location.search).get('view') === 'preview'
  const [htmlCode, setHtmlCode] = useState(STARTER_HTML)
  const [cssCode, setCssCode] = useState(STARTER_CSS)
  const [templates, setTemplates] = useState([])
  const [showSidebar, setShowSidebar] = useState(true)
  const [showPreview, setShowPreview] = useState(true)
  const [saved, setSaved] = useState(true)
  const [leftPaneWidth, setLeftPaneWidth] = useState(50)
  const [resizing, setResizing] = useState(false)
  const [editorTab, setEditorTab] = useState('html')
  const [lock, setLock] = useState({
    locked_by: null,
    locked_by_name: null,
    lock_acquired_at: null,
    lock_heartbeat_at: null,
    lock_expires_at: null,
  })
  const [editingEnabled, setEditingEnabled] = useState(false)
  const [lockBusy, setLockBusy] = useState(false)
  const [lockError, setLockError] = useState('')
  const saveTimer = useRef(null)
  const splitContainerRef = useRef(null)
  const previewIframeRef = useRef(null)
  const htmlFileInputRef = useRef(null)
  const cssFileInputRef = useRef(null)

  const loadCode = useCallback(async () => {
    const { data } = await supabase
      .from('team_code')
      .select('code, html_code, css_code, lock_user_id, lock_username, lock_acquired_at, lock_heartbeat_at, lock_expires_at')
      .eq('id', teamId)
      .single()

    setHtmlCode(data?.html_code || data?.code || STARTER_HTML)
    setCssCode(data?.css_code || STARTER_CSS)
    setLock({
      locked_by: data?.lock_user_id ?? null,
      locked_by_name: data?.lock_username ?? null,
      lock_acquired_at: data?.lock_acquired_at ?? null,
      lock_heartbeat_at: data?.lock_heartbeat_at ?? null,
      lock_expires_at: data?.lock_expires_at ?? null,
    })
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

    const teamSub = supabase
      .channel(`team-code-${teamId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_code', filter: `id=eq.${teamId}` }, payload => {
        const next = payload.new

        setLock({
          locked_by: next?.lock_user_id ?? null,
          locked_by_name: next?.lock_username ?? null,
          lock_acquired_at: next?.lock_acquired_at ?? null,
          lock_heartbeat_at: next?.lock_heartbeat_at ?? null,
          lock_expires_at: next?.lock_expires_at ?? null,
        })

        if (!editingEnabled) {
          setHtmlCode(next?.html_code || next?.code || STARTER_HTML)
          setCssCode(next?.css_code || STARTER_CSS)
        }
      })
      .subscribe()

    return () => {
      window.clearTimeout(initialLoadTimer)
      supabase.removeChannel(templateSub)
      supabase.removeChannel(teamSub)
    }
  }, [fetchTemplates, loadCode, teamId, editingEnabled])

  function queueSave(nextHtml, nextCss) {
    setSaved(false)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      await supabase
        .from('team_code')
        .update({
          code: nextHtml,
          html_code: nextHtml,
          css_code: nextCss,
          updated_at: new Date().toISOString(),
        })
        .eq('id', teamId)
      setSaved(true)
    }, 2000)
  }

  function handleHtmlChange(val) {
    if (!editingEnabled) return
    const nextHtml = val || ''
    setHtmlCode(nextHtml)
    queueSave(nextHtml, cssCode)
  }

  function handleCssChange(val) {
    if (!editingEnabled) return
    const nextCss = val || ''
    setCssCode(nextCss)
    queueSave(htmlCode, nextCss)
  }

  async function importFromFile(kind, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !editingEnabled) return
    const text = await file.text()
    if (kind === 'html') {
      setHtmlCode(text)
      setEditorTab('html')
      queueSave(text, cssCode)
    } else {
      setCssCode(text)
      setEditorTab('css')
      queueSave(htmlCode, text)
    }
  }

  async function downloadCode() {
    await downloadProjectZip({
      htmlCode,
      cssCode,
      filenameBase: team.name.replace(/\s+/g, '-'),
    })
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
    doc.write(buildPreviewDocument(htmlCode, cssCode))
    doc.close()
  }, [htmlCode, cssCode])

  const lockActive = (() => {
    if (!lock?.lock_expires_at) return false
    const exp = new Date(lock.lock_expires_at).getTime()
    if (Number.isNaN(exp)) return false
    return exp > Date.now()
  })()

  const currentUserId = user?.id ?? null
  const holdsLock = lockActive && currentUserId != null && lock?.locked_by === currentUserId
  const someoneElseHoldsLock = lockActive && lock?.locked_by != null && lock?.locked_by !== currentUserId

  const canEdit = !previewOnly && holdsLock && editingEnabled

  async function refreshLockState() {
    const { data } = await supabase
      .from('team_code')
      .select('lock_user_id, lock_username, lock_acquired_at, lock_heartbeat_at, lock_expires_at')
      .eq('id', teamId)
      .single()

    setLock({
      locked_by: data?.lock_user_id ?? null,
      locked_by_name: data?.lock_username ?? null,
      lock_acquired_at: data?.lock_acquired_at ?? null,
      lock_heartbeat_at: data?.lock_heartbeat_at ?? null,
      lock_expires_at: data?.lock_expires_at ?? null,
    })
  }

  async function startEditing() {
    if (!currentUserId || !user?.username) return
    setLockError('')
    setLockBusy(true)
    try {
      const { data, error } = await supabase.rpc('acquire_team_lock', {
        p_team_id: teamId,
        p_user_id: currentUserId,
        p_username: user.username,
        p_ttl_seconds: 45,
      })
      if (error) throw error

      const row = Array.isArray(data) ? data[0] : data
      if (!row?.success) {
        setEditingEnabled(false)
        await refreshLockState()
        return
      }

      setLock({
        locked_by: row.out_lock_user_id ?? row.lock_user_id ?? null,
        locked_by_name: row.out_lock_username ?? row.lock_username ?? null,
        lock_acquired_at: row.out_lock_acquired_at ?? row.lock_acquired_at ?? null,
        lock_heartbeat_at: row.out_lock_heartbeat_at ?? row.lock_heartbeat_at ?? null,
        lock_expires_at: row.out_lock_expires_at ?? row.lock_expires_at ?? null,
      })
      setEditingEnabled(true)
    } catch (e) {
      setLockError(e?.message || 'Could not acquire the edit lock.')
      setEditingEnabled(false)
      await refreshLockState()
    } finally {
      setLockBusy(false)
    }
  }

  async function stopEditing() {
    if (!currentUserId) return
    setLockError('')
    setLockBusy(true)
    try {
      const { error } = await supabase.rpc('release_team_lock', {
        p_team_id: teamId,
        p_user_id: currentUserId,
      })
      if (error) throw error
      setEditingEnabled(false)
      await refreshLockState()
    } catch (e) {
      setLockError(e?.message || 'Could not release the edit lock.')
    } finally {
      setLockBusy(false)
    }
  }

  useEffect(() => {
    if (!holdsLock || !editingEnabled) return undefined

    let cancelled = false

    async function heartbeat() {
      if (cancelled) return
      if (document.hidden) return
      const { error } = await supabase.rpc('heartbeat_team_lock', {
        p_team_id: teamId,
        p_user_id: currentUserId,
        p_ttl_seconds: 45,
      })
      if (error) {
        setEditingEnabled(false)
        await refreshLockState()
      }
    }

    const t = window.setInterval(heartbeat, 15000)
    heartbeat()

    function onVisibility() {
      if (document.hidden) setEditingEnabled(false)
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [holdsLock, editingEnabled, teamId, currentUserId])

  useEffect(() => {
    if (!holdsLock) setEditingEnabled(false)
  }, [holdsLock])

  if (!team) return <div className="game-bg content-layer" style={{ padding: '2rem' }}>Team not found</div>

  return (
    <div className="game-bg" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div className="content-layer" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <div className="glass-panel" style={{ background: team.gradient, borderRadius: '0 0 16px 16px', padding: '12px 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, color: 'white', fontSize: '18px' }}>{team.name}</h1>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: '12px' }}>
              Hackathon workspace · {saved ? '✓ Saved' : 'Saving...'}
            </p>
            {!previewOnly && (
              <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: 'rgba(255,255,255,0.92)',
                    background: 'rgba(15,23,42,0.22)',
                    border: '1px solid rgba(255,255,255,0.25)',
                    borderRadius: 999,
                    padding: '6px 10px',
                  }}
                >
                  {lockActive
                    ? someoneElseHoldsLock
                      ? `Currently being edited by ${lock.locked_by_name || 'another student'}`
                      : holdsLock
                        ? `You hold the edit lock${editingEnabled ? ' (editing)' : ' (viewing)'}`
                        : 'Edit lock active'
                    : 'No one is editing'}
                </span>

                {!lockActive && (
                  <button
                    onClick={startEditing}
                    className="btn-muted"
                    disabled={lockBusy}
                    style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.45)' }}
                  >
                    Start Editing
                  </button>
                )}

                {holdsLock && !editingEnabled && (
                  <button
                    onClick={() => setEditingEnabled(true)}
                    className="btn-muted"
                    disabled={lockBusy}
                    style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.45)' }}
                  >
                    Resume Editing
                  </button>
                )}

                {holdsLock && editingEnabled && (
                  <button
                    onClick={stopEditing}
                    className="btn-muted"
                    disabled={lockBusy}
                    style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.45)' }}
                  >
                    Stop Editing
                  </button>
                )}

                {lockError ? (
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(254,202,202,0.95)' }}>
                    {lockError}
                  </span>
                ) : null}
              </div>
            )}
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

              {/* <button
                onClick={() => {
                  setHtmlCode(STARTER_HTML)
                  setCssCode(STARTER_CSS)
                  setSaved(false)
                }}
                className="btn-gradient"
                style={{ textAlign: 'left', justifyContent: 'flex-start' }}
              >
                ↓ Starter template
              </button> */}

              <button
                type="button"
                onClick={() => htmlFileInputRef.current?.click()}
                className="btn-muted"
                style={{ textAlign: 'left', justifyContent: 'flex-start' }}
              >
                ↑ Import HTML
              </button>
              <input
                ref={htmlFileInputRef}
                type="file"
                accept=".html,.htm,text/html"
                onChange={e => importFromFile('html', e)}
                style={{ display: 'none' }}
              />

              <button
                type="button"
                onClick={() => cssFileInputRef.current?.click()}
                className="btn-muted"
                style={{ textAlign: 'left', justifyContent: 'flex-start' }}
              >
                ↑ Import CSS
              </button>
              <input
                ref={cssFileInputRef}
                type="file"
                accept=".css,text/css"
                onChange={e => importFromFile('css', e)}
                style={{ display: 'none' }}
              />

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
                          href={`data:text/html;charset=utf-8,${encodeURIComponent(t.html_content || t.content || '')}`}
                          download={`${t.filename || 'template'}.html`}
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
                ↓ Download ZIP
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
                <div style={{ display: 'flex', gap: '8px', padding: '10px 12px', borderBottom: '1px solid rgba(148,163,184,0.16)', background: 'rgba(15,23,42,0.82)' }}>
                  <button
                    onClick={() => setEditorTab('html')}
                    className={editorTab === 'html' ? 'btn-gradient' : 'btn-muted'}
                    style={{ fontSize: '12px', padding: '6px 12px' }}
                  >
                    HTML
                  </button>
                  <button
                    onClick={() => setEditorTab('css')}
                    className={editorTab === 'css' ? 'btn-gradient' : 'btn-muted'}
                    style={{ fontSize: '12px', padding: '6px 12px' }}
                  >
                    CSS
                  </button>
                </div>
                <Editor
                  height="calc(100% - 49px)"
                  defaultLanguage={editorTab === 'html' ? 'html' : 'css'}
                  language={editorTab === 'html' ? 'html' : 'css'}
                  value={editorTab === 'html' ? htmlCode : cssCode}
                  onChange={editorTab === 'html' ? handleHtmlChange : handleCssChange}
                  theme="vs-dark"
                  options={{
                    fontSize: 14,
                    minimap: { enabled: false },
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    readOnly: !canEdit,
                    domReadOnly: !canEdit,
                  }}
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
