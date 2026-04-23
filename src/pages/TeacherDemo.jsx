import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { supabase } from '../supabase'
import HtmlImageUploadTool from '../components/HtmlImageUploadTool'
import { buildPreviewDocument } from '../utils/htmlCssProject'

const STARTER_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Demo</title>
</head>
<body>
  <h1>Hello Year 8!</h1>
  <p>Start typing to see changes live...</p>
</body>
</html>`

const STARTER_CSS = `body { font-family: Arial, sans-serif; padding: 2rem; background: #f5f5f5; }
h1 { color: #2563eb; }`

export default function TeacherDemo() {
  const [htmlCode, setHtmlCode] = useState(STARTER_HTML)
  const [cssCode, setCssCode] = useState(STARTER_CSS)
  const [editorTab, setEditorTab] = useState('html')
  const [pushed, setPushed] = useState(false)
  const previewIframeRef = useRef(null)
  const htmlFileInputRef = useRef(null)
  const cssFileInputRef = useRef(null)

  useEffect(() => {
    const iframe = previewIframeRef.current
    if (!iframe) return

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return

    doc.open()
    doc.write(buildPreviewDocument(htmlCode, cssCode))
    doc.close()
  }, [htmlCode, cssCode])

  async function pushToStudents() {
    await supabase
      .from('phase_control')
      .update({
        demo_code: htmlCode,
        demo_html: htmlCode,
        demo_css: cssCode,
        demo_pushed: true,
      })
      .eq('id', 1)

    setPushed(true)
    setTimeout(() => setPushed(false), 2000)
  }

  async function clearFromStudents() {
    await supabase
      .from('phase_control')
      .update({
        demo_code: '',
        demo_html: '',
        demo_css: '',
        demo_pushed: false,
      })
      .eq('id', 1)
  }

  async function importFromFile(kind, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const text = await file.text()

    if (kind === 'html') {
      setHtmlCode(text)
      setEditorTab('html')
    } else {
      setCssCode(text)
      setEditorTab('css')
    }
  }

  return (
    <div className="game-bg" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div className="content-layer" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <div
          className="glass-panel"
          style={{
            margin: '1rem 1rem 0',
            padding: '12px 1.2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '18px' }}>Teacher Demo Editor</h1>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '12px' }}>
              Type HTML + CSS — students see it live on /learn when you push
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={clearFromStudents} className="btn-muted">
              Clear from students
            </button>
            <button
              onClick={pushToStudents}
              className="btn-gradient"
              style={pushed ? { background: 'linear-gradient(120deg, #16a34a, #06b6d4)' } : undefined}
            >
              {pushed ? '✓ Pushed!' : 'Push to students'}
            </button>
          </div>
        </div>

        <div style={{ padding: '0 1rem 1rem', marginTop: '0.75rem' }}>
          <div
            className="glass-panel"
            style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => htmlFileInputRef.current?.click()} className="btn-muted">
                Import HTML
              </button>
              <input
                ref={htmlFileInputRef}
                type="file"
                accept=".html,.htm,text/html"
                onChange={e => importFromFile('html', e)}
                style={{ display: 'none' }}
              />

              <button type="button" onClick={() => cssFileInputRef.current?.click()} className="btn-muted">
                Import CSS
              </button>
              <input
                ref={cssFileInputRef}
                type="file"
                accept=".css,text/css"
                onChange={e => importFromFile('css', e)}
                style={{ display: 'none' }}
              />
            </div>

            <HtmlImageUploadTool prefix="teacher-demo" title="Uploaded images" />
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '1rem' }}>
          <div
            className="glass-panel"
            style={{ flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, overflow: 'hidden' }}
          >
            <div
              style={{
                display: 'flex',
                gap: '8px',
                padding: '10px 12px',
                borderBottom: '1px solid rgba(148,163,184,0.16)',
                background: 'rgba(15,23,42,0.82)',
              }}
            >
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
              onChange={val => (editorTab === 'html' ? setHtmlCode(val || '') : setCssCode(val || ''))}
              theme="vs-dark"
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                wordWrap: 'on',
                scrollBeyondLastLine: false,
              }}
            />
          </div>

          <div
            className="glass-panel"
            style={{ flex: 1, background: '#f8fafc', borderTopLeftRadius: 0, borderBottomLeftRadius: 0, overflow: 'hidden' }}
          >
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