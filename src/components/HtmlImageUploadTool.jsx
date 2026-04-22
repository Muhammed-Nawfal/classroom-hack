import { useMemo, useRef, useState } from 'react'
import { supabase } from '../supabase'

function sanitizeFilename(name) {
  return (name || 'image')
    .replaceAll('\\', '_')
    .split('/')
    .pop()
    .replace(/[^\w.\-]+/g, '_')
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export default function HtmlImageUploadTool({
  prefix = 'uploads',
  title = 'Images',
}) {
  const fileInputRef = useRef(null)
  const [items, setItems] = useState([])
  const [status, setStatus] = useState({ type: 'idle', message: '' })

  const sortedItems = useMemo(() => [...items].sort((a, b) => b.createdAt - a.createdAt), [items])

  async function copy(text) {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setStatus({ type: 'success', message: 'Copied URL' })
      window.setTimeout(() => setStatus({ type: 'idle', message: '' }), 900)
    } catch {
      setStatus({ type: 'error', message: 'Copy failed' })
    }
  }

  async function uploadFile(file) {
    const id = makeId()
    const safeName = sanitizeFilename(file.name)
    const path = `${prefix}/${Date.now()}-${id}-${safeName}`

    setStatus({ type: 'uploading', message: 'Uploading…' })

    const { error: uploadError } = await supabase.storage
      .from('student-images')
      .upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false })

    if (uploadError) {
      setStatus({ type: 'error', message: uploadError.message })
      return
    }

    const { data } = supabase.storage.from('student-images').getPublicUrl(path)
    const publicUrl = data?.publicUrl || ''

    setItems(prev => [
      ...prev,
      {
        id,
        name: safeName,
        path,
        publicUrl,
        createdAt: Date.now(),
      },
    ])

    setStatus({ type: 'success', message: 'Uploaded' })
    window.setTimeout(() => setStatus({ type: 'idle', message: '' }), 1200)
  }

  async function onPick(e) {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    for (const file of files) {
      // sequential keeps UI/status simple and avoids rate spikes
      // eslint-disable-next-line no-await-in-loop
      await uploadFile(file)
    }
  }

  return (
    <div
      style={{
        marginTop: '10px',
        padding: '10px',
        borderRadius: '10px',
        background: 'rgba(15,23,42,0.55)',
        border: '1px solid rgba(148,163,184,0.22)',
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '5px', flexWrap: 'wrap', minWidth: 0 }}>
          <div style={{ color: '#e2e8f0', fontSize: '12px', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {title}
          </div>

        <div style={{ display: 'flex', alignItems: 'center', flex: '0 0 auto' }}>
          <button
            type="button"
            className="btn-muted"
            style={{ fontSize: '12px', padding: '4px 6px', whiteSpace: 'nowrap' }}
            onClick={() => fileInputRef.current?.click()}
            disabled={status.type === 'uploading'}
          >
            +
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={onPick}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      {status.type !== 'idle' && (
        <div
          style={{
            marginTop: '8px',
            fontSize: '12px',
            color: status.type === 'error' ? '#f87171' : status.type === 'success' ? '#4ade80' : '#cbd5e1',
          }}
        >
          {status.message}
        </div>
      )}

      {sortedItems.length > 0 && (
        <div style={{ marginTop: '20px', display: 'grid', gap: '8px' }}>
          {sortedItems.map(item => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
                flexWrap: 'wrap',
                padding: '8px',
                borderRadius: '10px',
                background: 'rgba(2,6,23,0.35)',
                border: '1px solid rgba(148,163,184,0.18)',
                maxWidth: '100%',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >

              <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                <div style={{ color: '#e2e8f0', fontSize: '12px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginLeft: 'auto', flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn-muted"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                  onClick={() => copy(item.publicUrl)}
                  disabled={!item.publicUrl}
                >
                  Copy URL
                </button>
                <button
                  type="button"
                  className="btn-muted"
                  style={{ fontSize: '12px', padding: '6px 10px', color: '#fda4af', borderColor: 'rgba(244,63,94,0.35)' }}
                  onClick={() => setItems(prev => prev.filter(x => x.id !== item.id))}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

