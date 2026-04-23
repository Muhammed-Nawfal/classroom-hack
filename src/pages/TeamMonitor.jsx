import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import Editor from "@monaco-editor/react";

const TEAMS = [
  { id: 1, name: 'Blue', color: '#2563eb', gradient: 'linear-gradient(130deg, #2563eb, #06b6d4)' },
  { id: 2, name: 'Green', color: '#16a34a', gradient: 'linear-gradient(130deg, #16a34a, #06b6d4)' },
  { id: 3, name: 'Amber', color: '#d97706', gradient: 'linear-gradient(130deg, #f59e0b, #fb7185)' },
  { id: 4, name: 'Coral', color: '#e11d48', gradient: 'linear-gradient(130deg, #e11d48, #8b5cf6)' },
  { id: 5, name: 'Purple', color: '#7c3aed', gradient: 'linear-gradient(130deg, #7c3aed, #c084fc)' },
  { id: 6, name: 'Red', color: '#dc2626', gradient: 'linear-gradient(130deg, #dc2626, #fb7185)' },
  { id: 7, name: 'Slate', color: '#334155', gradient: 'linear-gradient(130deg, #334155, #64748b)' },
  { id: 8, name: 'Teal', color: '#0f766e', gradient: 'linear-gradient(130deg, #0f766e, #14b8a6)' },
  { id: 9, name: 'Violet', color: '#9333ea', gradient: 'linear-gradient(130deg, #9333ea, #06b6d4)' },
  { id: 10, name: 'Sky', color: '#0891b2', gradient: 'linear-gradient(130deg, #0891b2, #60a5fa)' },
]

export default function TeamMonitor() {
  const { id } = useParams()
  const location = useLocation()
  const teamId = Number(id)
  const team = TEAMS.find(t => t.id === teamId)
  const isFullPreview = location.pathname.endsWith('/full')

  const [code, setCode] = useState('')
  const [leftPaneWidth, setLeftPaneWidth] = useState(50)
  const [resizing, setResizing] = useState(false)
  const fullPreviewIframeRef = useRef(null)
  const splitPreviewIframeRef = useRef(null)

  useEffect(() => {
    let mounted = true

    async function fetchCode() {
      const { data } = await supabase.from('team_code').select('code').eq('id', teamId).single()
      if (mounted) setCode(data?.code || '')
    }

    if (team) fetchCode()

    const sub = supabase
      .channel(`team-monitor-${teamId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_code', filter: `id=eq.${teamId}` }, payload => {
        setCode(payload.new?.code || '')
      })
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(sub)
    }
  }, [teamId, team])

  useEffect(() => {
    if (!resizing) return undefined

    function onMove(e) {
      const nextWidth = (e.clientX / window.innerWidth) * 100
      if (nextWidth >= 20 && nextWidth <= 80) {
        setLeftPaneWidth(nextWidth)
      }
    }

    function onUp() {
      setResizing(false)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [resizing])

  const previewHtml = useMemo(() => code || '<h1 style="font-family:sans-serif;padding:2rem;">No code yet</h1>', [code])

  useEffect(() => {
    const iframe = isFullPreview ? fullPreviewIframeRef.current : splitPreviewIframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    doc.open()
    doc.write(previewHtml || '')
    doc.close()
  }, [isFullPreview, previewHtml])

  function openFullscreenPreview() {
    window.open(`/monitor/${teamId}/full`, '_blank', 'noopener,noreferrer')
  }

  if (!team) {
    return (
      <div className="game-bg">
        <div className="content-layer" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#f8fafc' }}>
          Team not found.
        </div>
      </div>
    )
  }

  if (isFullPreview) {
    const toolbarHeight = 64
  
    return (
      <div
        style={{
          width: '100vw',
          height: '100vh',
          background: '#0a0a1a',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'fixed',
            top: '12px',
            left: '12px',
            right: '12px',
            zIndex: 10,
            height: `${toolbarHeight - 24}px`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <div
            className="glass-panel"
            style={{
              padding: '0.45rem 0.75rem',
              background: team.gradient,
            }}
          >
            <h1 style={{ margin: 0, fontSize: '14px', color: '#fff' }}>
              {team.name} - Full Screen Preview
            </h1>
          </div>
  
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() =>
                window.open(`/monitor/${teamId}`, '_blank', 'noopener,noreferrer')
              }
              className="btn-muted"
              style={{ background: 'rgba(15,23,42,0.72)' }}
            >
              Open Split View
            </button>
  
            <button
              onClick={() => window.close()}
              className="btn-muted"
              style={{ background: 'rgba(15,23,42,0.72)' }}
            >
              Close Tab
            </button>
          </div>
        </div>
  
        <div
          style={{
            width: '100%',
            height: '100%',
            paddingTop: `${toolbarHeight}px`,
            boxSizing: 'border-box',
          }}
        >
          <iframe
            ref={fullPreviewIframeRef}
            title={`${team.name} Full Preview`}
            sandbox="allow-scripts allow-same-origin"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
              background: '#fff',
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div
      className="game-bg"
      style={{ height: "100vh", overflow: "hidden" }}
    >
      <div
        className="content-layer"
        style={{
          height: "100%",
          padding: "1rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.8rem",
          boxSizing: "border-box",
        }}
      >
        {/* HEADER */}
        <div
          className="glass-panel"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0.8rem 1rem",
            background: team.gradient,
            flexShrink: 0,
          }}
        >
          <h1 style={{ margin: 0, fontSize: "18px", color: "#fff" }}>
            {team.name} Monitor
          </h1>

          <button
            onClick={openFullscreenPreview}
            className="btn-muted"
            style={{
              background: "rgba(255,255,255,0.2)",
              borderColor: "rgba(255,255,255,0.35)",
            }}
          >
            Open Full Screen Preview
          </button>
        </div>

        {/* MAIN SPLIT */}
        <div
          className="glass-panel"
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            overflow: "hidden",
          }}
        >
          {/* LEFT: CODE (Monaco Read-Only) */}
          <div
            style={{
              width: `${leftPaneWidth}%`,
              minWidth: 0,
              background: "#0f172a",
              borderRight: "1px solid rgba(148,163,184,0.28)",
            }}
          >
            <Editor
              height="100%"
              defaultLanguage="html"
              value={code || "<!-- No code yet -->"}
              theme="vs-dark"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: "on",
                scrollBeyondLastLine: false,
                lineNumbers: "on",
                folding: true,
              }}
            />
          </div>

          {/* RESIZER */}
          <div
            onMouseDown={() => setResizing(true)}
            style={{
              width: "10px",
              cursor: "col-resize",
              background:
                "linear-gradient(180deg, rgba(99,102,241,0.55), rgba(6,182,212,0.55))",
              boxShadow: "0 0 16px rgba(99,102,241,0.35)",
              flexShrink: 0,
            }}
          />

          {/* RIGHT: PREVIEW */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              background: "#f8fafc",
              overflow: "hidden",
            }}
          >
            <iframe
              ref={splitPreviewIframeRef}
              title={`${team.name} Live Preview`}
              sandbox="allow-scripts allow-same-origin"
              style={{
                width: "100%",
                height: "100%",
                border: "none",
                display: "block",
                background: "#fff",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
