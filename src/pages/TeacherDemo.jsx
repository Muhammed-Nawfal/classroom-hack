import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { supabase } from '../supabase'
import HtmlImageUploadTool from '../components/HtmlImageUploadTool'

const STARTER = `<!DOCTYPE html>
<html>
<head>
  <title>Demo</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 2rem; background: #f5f5f5; }
    h1 { color: #2563eb; }
  </style>
</head>
<body>
  <h1>Hello Year 8!</h1>
  <p>Start typing to see changes live...</p>
</body>
</html>`

export default function TeacherDemo() {
  const [code, setCode] = useState(STARTER)
  const [pushed, setPushed] = useState(false)
  const previewIframeRef = useRef(null)

  useEffect(() => {
    const iframe = previewIframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    doc.open()
    doc.write(code || '')
    doc.close()
  }, [code])

  async function pushToStudents() {
    await supabase.from('phase_control').update({ demo_code: code, demo_pushed: true }).eq('id', 1)
    setPushed(true)
    setTimeout(() => setPushed(false), 2000)
  }

  async function clearFromStudents() {
    await supabase.from('phase_control').update({ demo_code: '', demo_pushed: false }).eq('id', 1)
  }

  return (
    <div className="game-bg" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div className="content-layer" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div className="glass-panel" style={{ margin: '1rem 1rem 0', padding: '12px 1.2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '18px' }}>Teacher Demo Editor</h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '12px' }}>Type HTML — students see it live on /learn when you push</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={clearFromStudents} className="btn-muted">
            Clear from students
          </button>
          <button onClick={pushToStudents} className="btn-gradient" style={pushed ? { background: 'linear-gradient(120deg, #16a34a, #06b6d4)' } : undefined}>
            {pushed ? '✓ Pushed!' : 'Push to students'}
          </button>
        </div>
      </div>

      <div style={{ padding: '0 1rem 1rem', marginTop: '0.75rem' }}>
        <div className="glass-panel" style={{ padding: '0.9rem 1rem' }}>
          <HtmlImageUploadTool prefix="teacher-demo" title="Uploaded images" />
        </div>
      </div>

      {/* Split screen */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '1rem' }}>
        {/* Editor */}
        <div className="glass-panel" style={{ flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, overflow: 'hidden' }}>
          <Editor
            height="100%"
            defaultLanguage="html"
            value={code}
            onChange={val => setCode(val || '')}
            theme="vs-dark"
            options={{ fontSize: 14, minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false }}
          />
        </div>

        {/* Live preview */}
        <div className="glass-panel" style={{ flex: 1, background: '#f8fafc', borderTopLeftRadius: 0, borderBottomLeftRadius: 0, overflow: 'hidden' }}>
          <iframe
            ref={previewIframeRef}
            style={{ width: '100%', height: '100%', border: 'none' }}
            sandbox="allow-scripts allow-same-origin"
            title="Live preview"
          />
        </div>
      </div>
      </div>
    </div>
  )
}