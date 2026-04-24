import { useState } from 'react'
import { supabase } from '../supabase'
import { useAuth } from '../auth/useAuth'

const TEAMS = [
  { id: 1, name: 'Blue' },
  { id: 2, name: 'Green' },
  { id: 3, name: 'Amber' },
  { id: 4, name: 'Coral' },
  { id: 5, name: 'Purple' },
  { id: 6, name: 'Red' },
  { id: 7, name: 'Slate' },
  { id: 8, name: 'Teal' },
  { id: 9, name: 'Violet' },
  { id: 10, name: 'Sky' },
]

export default function Submit() {
  const { user } = useAuth()
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')

  const teamId = user?.team_id ? Number(user.team_id) : null
  const team = TEAMS.find(t => t.id === teamId)

  async function uploadZip() {
    if (!teamId) {
      setMessage('You are not assigned to a team.')
      return
    }

    if (!file) {
      setMessage('Please choose a ZIP file first.')
      return
    }

    if (!file.name.toLowerCase().endsWith('.zip')) {
      setMessage('Only ZIP files are allowed.')
      return
    }

    setUploading(true)
    setMessage('')

    try {
      const safeTeamName = (team?.name || `team-${teamId}`).replace(/[^\w.-]+/g, '-').toLowerCase()
      const safeFileName = file.name.replace(/[^\w.-]+/g, '-').toLowerCase()
      const storagePath = `team-${teamId}/${Date.now()}-${safeFileName}`

      const { error: uploadError } = await supabase.storage
        .from('team-submissions')
        .upload(storagePath, file, {
          contentType: 'application/zip',
          upsert: false,
        })

      if (uploadError) throw uploadError

      const { error: insertError } = await supabase.from('team_submissions').insert({
        team_id: teamId,
        file_name: `${safeTeamName}-${safeFileName}`,
        storage_path: storagePath,
        uploaded_by: user?.id ?? null,
        uploaded_by_name: user?.username ?? null,
      })

      if (insertError) throw insertError

      setFile(null)
      setMessage('ZIP uploaded successfully.')
    } catch (err) {
      setMessage(err?.message || 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ minHeight: '100vh', padding: '2rem', color: '#f8fafc' }}>
        <div className="glass-panel" style={{ maxWidth: '700px', margin: '0 auto', padding: '1.5rem' }}>
          <h1 style={{ marginTop: 0 }}>Submit ZIP File</h1>

          <p style={{ color: '#cbd5e1' }}>
            Team: <strong>{team ? team.name : 'No team assigned'}</strong>
          </p>

          <input
            type="file"
            accept=".zip,application/zip"
            onChange={e => setFile(e.target.files?.[0] || null)}
            style={{
              display: 'block',
              margin: '1rem 0',
              color: '#f8fafc',
            }}
          />

          <button
            onClick={uploadZip}
            disabled={uploading}
            className="btn-gradient"
          >
            {uploading ? 'Uploading...' : 'Upload ZIP'}
          </button>

          {message && (
            <p style={{ marginTop: '1rem', color: message.includes('success') ? '#4ade80' : '#f87171' }}>
              {message}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}