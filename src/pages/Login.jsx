import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../supabase'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isAuthenticated } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const fromPathname = useMemo(() => {
    const from = location.state?.from
    return typeof from?.pathname === 'string' ? from.pathname : '/'
  }, [location.state])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const u = username.trim()
    if (!u || !password) {
      setError('Please enter a username and password.')
      return
    }

    setSubmitting(true)
    try {
      const { data, error: queryError } = await supabase
        .from('users')
        .select('id, username, team_id, role')
        .eq('username', u)
        .eq('password', password)
        .maybeSingle()

      if (queryError) {
        setError(queryError.message || 'Login failed.')
        return
      }

      if (!data) {
        setError('Invalid username or password.')
        return
      }

      login({
        id: data.id,
        username: data.username,
        team_id: data.team_id ?? null,
        role: data.role ?? 'student',
        name: data.username,
      })
      navigate(fromPathname, { replace: true })
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (isAuthenticated) {
    return (
      <div className="game-bg">
        <div className="content-layer" style={{ maxWidth: 820, margin: '0 auto', padding: '3rem 2rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h1 style={{ margin: 0, color: '#f8fafc', fontSize: 28, fontWeight: 900 }}>You’re already logged in</h1>
            <p style={{ margin: '0.75rem 0 0', color: '#cbd5e1' }}>Continue to the app.</p>
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button className="btn-gradient" onClick={() => navigate('/', { replace: true })}>
                Go Home
              </button>
              <button className="btn-muted" onClick={() => navigate(fromPathname, { replace: true })}>
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ maxWidth: 820, margin: '0 auto', padding: '3rem 2rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h1 style={{ margin: 0, color: '#f8fafc', fontSize: 34, fontWeight: 950 }}>Login</h1>
          <p style={{ margin: '0.75rem 0 1.25rem', color: '#cbd5e1' }}>
            Enter your username and password to access protected pages.
          </p>

          <form onSubmit={onSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ color: '#e2e8f0', fontWeight: 700 }}>Username</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. nawfal"
                autoComplete="username"
                style={{
                  width: '100%',
                  borderRadius: 12,
                  padding: '0.75rem 0.9rem',
                  background: 'rgba(2, 6, 23, 0.5)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#f8fafc',
                  outline: 'none',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ color: '#e2e8f0', fontWeight: 700 }}>Password</span>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                type="password"
                autoComplete="current-password"
                style={{
                  width: '100%',
                  borderRadius: 12,
                  padding: '0.75rem 0.9rem',
                  background: 'rgba(2, 6, 23, 0.5)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#f8fafc',
                  outline: 'none',
                }}
              />
            </label>

            {error ? (
              <div
                role="alert"
                style={{
                  marginTop: 4,
                  padding: '0.75rem 0.85rem',
                  borderRadius: 12,
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  background: 'rgba(127, 29, 29, 0.25)',
                  color: '#fecaca',
                  fontWeight: 650,
                }}
              >
                {error}
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: 6 }}>
              <button className="btn-gradient" type="submit" disabled={submitting} style={{ opacity: submitting ? 0.7 : 1 }}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
              <button className="btn-muted" type="button" onClick={() => navigate('/', { replace: true })} disabled={submitting}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

