import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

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

export default function TeacherSubmissions() {
  const [submissions, setSubmissions] = useState({})
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadSubmissions() {
    setLoading(true)

    const { data, error } = await supabase
      .from('team_submissions')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage(error.message)
      setLoading(false)
      return
    }

    const latest = {}

    data?.forEach(row => {
      if (!latest[row.team_id]) {
        latest[row.team_id] = row
      }
    })

    setSubmissions(latest)
    setLoading(false)
  }

  async function downloadSubmission(team) {
    const submission = submissions[team.id]
    if (!submission) return

    const { data, error } = await supabase.storage
      .from('team-submissions')
      .download(submission.storage_path)

    if (error || !data) {
      setMessage(error?.message || 'Download failed.')
      return
    }

    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = `${team.name.replace(/[^\w.-]+/g, '-').toLowerCase()}-submission.zip`
    a.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    loadSubmissions()

    const sub = supabase
      .channel('team-submissions-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_submissions' }, () => {
        loadSubmissions()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(sub)
    }
  }, [])

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ minHeight: '100vh', padding: '2rem', color: '#f8fafc' }}>
        <div className="glass-panel" style={{ maxWidth: '900px', margin: '0 auto', padding: '1.5rem' }}>
          <h1 style={{ marginTop: 0 }}>Team ZIP Submissions</h1>

          {loading && <p style={{ color: '#94a3b8' }}>Loading submissions...</p>}
          {message && <p style={{ color: '#f87171' }}>{message}</p>}

          <div style={{ display: 'grid', gap: '10px' }}>
            {TEAMS.map(team => {
              const submission = submissions[team.id]

              return (
                <div
                  key={team.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    background: 'rgba(15,23,42,0.7)',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800 }}>{team.name}</div>
                    <div style={{ color: '#94a3b8', fontSize: '13px' }}>
                      {submission
                        ? `${submission.file_name} uploaded by ${submission.uploaded_by_name || 'student'}`
                        : 'No ZIP uploaded yet'}
                    </div>
                  </div>

                  <button
                    onClick={() => downloadSubmission(team)}
                    disabled={!submission}
                    className={submission ? 'btn-gradient' : 'btn-muted'}
                  >
                    {submission ? 'Download ZIP' : 'Waiting'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}