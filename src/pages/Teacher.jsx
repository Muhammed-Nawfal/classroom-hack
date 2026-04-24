import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { downloadProjectZip } from '../utils/htmlCssProject'

const PASSWORD = 'teach2025'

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

function getBaseName(filename = '') {
  return filename.replace(/\.[^.]+$/, '').trim() || 'template'
}

export default function Teacher() {
  const [authed, setAuthed] = useState(false)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [templates, setTemplates] = useState([])
  const [teamCode, setTeamCode] = useState({})
  const [users, setUsers] = useState([])
  const [templateMessage, setTemplateMessage] = useState('')

  const [showCreateUserModal, setShowCreateUserModal] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState('student')
  const [userMessage, setUserMessage] = useState('')

  useEffect(() => {
    if (!authed) return

    fetchTemplates()
    fetchTeamCode()
    fetchUsers()

    const teamSub = supabase
      .channel('team_code')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_code' }, payload => {
        if (!payload.new) return
        setTeamCode(prev => ({
          ...prev,
          [payload.new.id]: {
            html: payload.new.html_code || payload.new.code || '',
            css: payload.new.css_code || '',
          },
        }))
      })
      .subscribe()

    const usersSub = supabase
      .channel('users')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        fetchUsers()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(teamSub)
      supabase.removeChannel(usersSub)
    }
  }, [authed])

  async function fetchTemplates() {
    const { data } = await supabase.from('templates').select('*').order('created_at')
    setTemplates(data || [])
  }

  async function fetchTeamCode() {
    const { data } = await supabase.from('team_code').select('*')
    const map = {}
    data?.forEach(t => {
      map[t.id] = {
        html: t.html_code || t.code || '',
        css: t.css_code || '',
      }
    })
    setTeamCode(map)
  }

  async function fetchUsers() {
    const { data } = await supabase.from('users').select('*').order('id', { ascending: true })
    setUsers(data || [])
  }

  async function handleUploadHtml(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const html = await file.text()
    const filename = getBaseName(file.name)

    const { data: existing } = await supabase
      .from('templates')
      .select('id')
      .eq('filename', filename)
      .order('created_at', { ascending: false })
      .limit(1)

    if (existing?.length) {
      await supabase
        .from('templates')
        .update({
          content: html,
          html_content: html,
        })
        .eq('id', existing[0].id)
    } else {
      await supabase.from('templates').insert({
        filename,
        content: html,
        html_content: html,
        css_content: '',
        is_live: false,
      })
    }

    setTemplateMessage(`Uploaded HTML for ${filename}`)
    fetchTemplates()
  }

  async function handleUploadCss(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const css = await file.text()
    const filename = getBaseName(file.name)

    const { data: existing } = await supabase
      .from('templates')
      .select('id, html_content, content')
      .eq('filename', filename)
      .order('created_at', { ascending: false })
      .limit(1)

    if (existing?.length) {
      await supabase
        .from('templates')
        .update({
          css_content: css,
        })
        .eq('id', existing[0].id)
    } else {
      await supabase.from('templates').insert({
        filename,
        content: '',
        html_content: '',
        css_content: css,
        is_live: false,
      })
    }

    setTemplateMessage(`Uploaded CSS for ${filename}`)
    fetchTemplates()
  }

  async function toggleLive(id, current) {
    await supabase.from('templates').update({ is_live: !current }).eq('id', id)
    fetchTemplates()
  }

  async function deleteTemplate(id) {
    await supabase.from('templates').delete().eq('id', id)
    fetchTemplates()
  }

  function resetCreateUserForm() {
    setNewUsername('')
    setNewPassword('')
    setNewRole('student')
    setUserMessage('')
  }

  async function createUser() {
    setUserMessage('')

    if (!newUsername.trim() || !newPassword.trim()) {
      setUserMessage('Username and password are required')
      return
    }

    const { error } = await supabase.from('users').insert({
      username: newUsername.trim(),
      password: newPassword.trim(),
      team_id: null,
      role: newRole,
    })

    if (error) {
      setUserMessage(error.message)
      return
    }

    setUserMessage('User created successfully')
    fetchUsers()

    setTimeout(() => {
      resetCreateUserForm()
      setShowCreateUserModal(false)
    }, 700)
  }

  async function assignTeam(userId, teamId) {
    const parsedTeamId = teamId === '' ? null : Number(teamId)

    const { error } = await supabase.from('users').update({ team_id: parsedTeamId }).eq('id', userId)

    if (!error) fetchUsers()
  }

  async function updateRole(userId, role) {
    const { error } = await supabase.from('users').update({ role }).eq('id', userId)

    if (!error) fetchUsers()
  }

  async function deleteUser(userId) {
    const confirmed = window.confirm('Delete this user?')
    if (!confirmed) return

    const { error } = await supabase.from('users').delete().eq('id', userId)

    if (!error) fetchUsers()
  }

  async function downloadTeam(teamId) {
    const project = teamCode[teamId] || { html: '', css: '' }
    await downloadProjectZip({
      htmlCode: project.html,
      cssCode: project.css,
      filenameBase: `team-${teamId}`,
    })
  }

  function downloadAll() {
    TEAMS.forEach(team => {
      downloadTeam(team.id)
    })
  }

  function openMonitorPopup(teamId) {
    window.open(
      `/monitor/${teamId}`,
      `team-monitor-${teamId}`,
      'popup=yes,width=1400,height=860,resizable=yes,scrollbars=yes'
    )
  }

  if (!authed) {
    return (
      <div
        className="game-bg"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
      >
        <div className="content-layer glass-panel" style={{ padding: '2rem', borderRadius: '16px', width: '360px' }}>
          <h2 style={{ color: '#f8fafc', margin: '0 0 1rem', fontSize: '24px' }}>Teacher Login</h2>

          <input
            type="password"
            placeholder="Enter password"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (input === PASSWORD) {
                  setAuthed(true)
                  setError('')
                } else {
                  setError('Wrong password')
                }
              }
            }}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '10px',
              border: '1px solid rgba(148,163,184,0.45)',
              background: 'rgba(15,23,42,0.7)',
              color: '#f8fafc',
              marginBottom: '8px',
            }}
          />

          {error && <p style={{ color: '#f87171', fontSize: '14px' }}>{error}</p>}

          <button
            onClick={() => {
              if (input === PASSWORD) {
                setAuthed(true)
                setError('')
              } else {
                setError('Wrong password')
              }
            }}
            className="btn-gradient"
            style={{ width: '100%', marginTop: '6px' }}
          >
            Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ minHeight: '100vh', color: '#f1f5f9', padding: '2rem' }}>
        <div
          className="glass-panel"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.2rem',
            padding: '1.1rem 1.3rem',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', color: '#f8fafc' }}>Teacher Control Panel</h1>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>All changes broadcast live to students</p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                resetCreateUserForm()
                setShowCreateUserModal(true)
              }}
              className="btn-gradient"
            >
              Create User
            </button>

            <a href="/teacher/demo" target="_blank" className="btn-gradient" rel="noreferrer">
              Open Demo Editor
            </a>

            <a href="/teacher-submissions" target="_blank" className="btn-gradient" rel="noreferrer">
  View ZIP Submissions
</a>

            <button onClick={() => setAuthed(false)} className="btn-muted">
              Lock
            </button>
          </div>
        </div>

        <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem', marginBottom: '1.2rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '18px', color: '#f8fafc' }}>User Accounts</h2>

            <span style={{ color: '#94a3b8', fontSize: '14px' }}>
              {users.length} user{users.length === 1 ? '' : 's'}
            </span>
          </div>

          {users.length === 0 ? (
            <p style={{ color: '#64748b' }}>No users created yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {users.map(user => (
                <div
                  key={user.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'minmax(140px, 1fr) minmax(140px, 1fr) minmax(140px, 1fr) minmax(140px, 1fr) auto',
                    gap: '10px',
                    alignItems: 'center',
                    padding: '12px',
                    background: 'rgba(15,23,42,0.7)',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '10px',
                  }}
                >
                  <div>
                    <div style={{ color: '#f8fafc', fontWeight: 700 }}>@{user.username}</div>
                  </div>

                  <div style={{ color: '#cbd5e1', fontSize: '14px' }}>
                    Password: <strong>{user.password}</strong>
                  </div>

                  <select
                    value={user.role || 'student'}
                    onChange={e => updateRole(user.id, e.target.value)}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: '1px solid rgba(148,163,184,0.45)',
                      background: 'rgba(15,23,42,0.85)',
                      color: '#f8fafc',
                    }}
                  >
                    <option value="student">student</option>
                    <option value="teacher">teacher</option>
                  </select>

                  <select
                    value={user.team_id ?? ''}
                    onChange={e => assignTeam(user.id, e.target.value)}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: '1px solid rgba(148,163,184,0.45)',
                      background: 'rgba(15,23,42,0.85)',
                      color: '#f8fafc',
                    }}
                  >
                    <option value="">No team</option>
                    {TEAMS.map(team => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => deleteUser(user.id)}
                    style={{
                      background: 'linear-gradient(120deg, #b91c1c, #f43f5e)',
                      border: 'none',
                      color: 'white',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem', marginBottom: '1.2rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '18px', color: '#f8fafc' }}>Templates</h2>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <label className="btn-gradient" style={{ cursor: 'pointer' }}>
                Upload HTML
                <input type="file" accept=".html,.htm,text/html" onChange={handleUploadHtml} style={{ display: 'none' }} />
              </label>

              <label className="btn-muted" style={{ cursor: 'pointer' }}>
                Upload CSS
                <input type="file" accept=".css,text/css" onChange={handleUploadCss} style={{ display: 'none' }} />
              </label>
            </div>
          </div>

          {templateMessage && (
            <p style={{ color: '#4ade80', fontSize: '13px', marginTop: 0 }}>
              {templateMessage}
            </p>
          )}

          {templates.length === 0 && (
            <p style={{ color: '#64748b' }}>No templates yet. Upload an HTML file or a CSS file.</p>
          )}

          {templates.map(t => (
            <div
              key={t.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px',
                background: 'rgba(15,23,42,0.7)',
                border: '1px solid rgba(148,163,184,0.2)',
                borderRadius: '10px',
                marginBottom: '8px',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '14px', color: '#f8fafc' }}>{t.filename}</span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: (t.html_content || t.content) ? 'rgba(59,130,246,0.15)' : 'rgba(100,116,139,0.15)',
                      color: (t.html_content || t.content) ? '#93c5fd' : '#94a3b8',
                      border: '1px solid rgba(148,163,184,0.25)',
                    }}
                  >
                    HTML
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: t.css_content ? 'rgba(168,85,247,0.15)' : 'rgba(100,116,139,0.15)',
                      color: t.css_content ? '#d8b4fe' : '#94a3b8',
                      border: '1px solid rgba(148,163,184,0.25)',
                    }}
                  >
                    CSS
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '12px',
                    color: t.is_live ? '#4ade80' : '#64748b',
                  }}
                >
                  {t.is_live ? 'LIVE' : 'OFF'}
                </span>

                <div
                  onClick={() => toggleLive(t.id, t.is_live)}
                  style={{
                    width: '44px',
                    height: '24px',
                    background: t.is_live ? '#16a34a' : '#334155',
                    borderRadius: '99px',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'background 0.2s',
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '3px',
                      left: t.is_live ? '23px' : '3px',
                      width: '18px',
                      height: '18px',
                      background: 'white',
                      borderRadius: '50%',
                      transition: 'left 0.2s',
                    }}
                  />
                </div>

                <button
                  onClick={() => deleteTemplate(t.id)}
                  style={{
                    background: 'linear-gradient(120deg, #b91c1c, #f43f5e)',
                    border: 'none',
                    color: 'white',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem', marginBottom: '1.2rem' }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '18px', color: '#f8fafc' }}>Live Monitor</h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {TEAMS.map(team => (
              <div
                key={team.id}
                className="glass-panel"
                style={{
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: '1px solid rgba(148,163,184,0.28)',
                }}
              >
                <div
                  style={{
                    background: team.gradient,
                    padding: '20px 30px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ color: 'white', fontWeight: '600', fontSize: '20px' }}>{team.name}</span>

                  <button
                    onClick={() => openMonitorPopup(team.id)}
                    style={{
                      background: 'rgba(255,255,255,0.24)',
                      border: '1px solid rgba(255,255,255,0.4)',
                      color: 'white',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      padding: '4px 10px',
                      fontWeight: 700,
                    }}
                  >
                    Popout Monitor
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ borderRadius: '14px', padding: '1.5rem' }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '18px', color: '#f8fafc' }}>Downloads</h2>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {TEAMS.map(team => (
              <button
                key={team.id}
                onClick={() => downloadTeam(team.id)}
                style={{
                  padding: '8px 16px',
                  background: team.gradient,
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                Download {team.name}
              </button>
            ))}

            <button onClick={downloadAll} className="btn-gradient">
              Download All
            </button>
          </div>
        </div>
      </div>

      {showCreateUserModal && (
        <div
          onClick={() => {
            resetCreateUserForm()
            setShowCreateUserModal(false)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            className="glass-panel"
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '1.4rem',
              borderRadius: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', color: '#f8fafc' }}>Create User</h2>
                <p style={{ margin: '6px 0 0', color: '#94a3b8', fontSize: '14px' }}>
                  Add a student or teacher account
                </p>
              </div>

              <button
                onClick={() => {
                  resetCreateUserForm()
                  setShowCreateUserModal(false)
                }}
                className="btn-muted"
              >
                Close
              </button>
            </div>

            <div style={{ display: 'grid', gap: '12px' }}>
              <input
                type="text"
                placeholder="Username"
                value={newUsername}
                onChange={e => setNewUsername(e.target.value)}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148,163,184,0.45)',
                  background: 'rgba(15,23,42,0.7)',
                  color: '#f8fafc',
                }}
              />

              <input
                type="text"
                placeholder="Password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148,163,184,0.45)',
                  background: 'rgba(15,23,42,0.7)',
                  color: '#f8fafc',
                }}
              />

              <select
                value={newRole}
                onChange={e => setNewRole(e.target.value)}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148,163,184,0.45)',
                  background: 'rgba(15,23,42,0.85)',
                  color: '#f8fafc',
                }}
              >
                <option value="student">student</option>
                <option value="teacher">teacher</option>
              </select>

              {userMessage && (
                <p
                  style={{
                    margin: 0,
                    color: userMessage.includes('success') ? '#4ade80' : '#f87171',
                    fontSize: '14px',
                  }}
                >
                  {userMessage}
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  onClick={() => {
                    resetCreateUserForm()
                    setShowCreateUserModal(false)
                  }}
                  className="btn-muted"
                >
                  Cancel
                </button>

                <button onClick={createUser} className="btn-gradient">
                  Save User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}