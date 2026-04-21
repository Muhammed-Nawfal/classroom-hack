import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export default function Denied() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const message = useMemo(() => {
    return typeof location.state?.message === 'string' ? location.state.message : 'Access denied.'
  }, [location.state])

  const allowedTeamId = useMemo(() => {
    const v = location.state?.allowedTeamId
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  }, [location.state])

  const isTeacherWithAllAccess = (user?.role ?? 'student') === 'teacher' && (user?.team_id ?? null) == null

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ maxWidth: 820, margin: '0 auto', padding: '3rem 2rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h1 style={{ margin: 0, color: '#f8fafc', fontSize: 32, fontWeight: 950 }}>Access denied</h1>
          <p style={{ margin: '0.75rem 0 0', color: '#cbd5e1', fontWeight: 650 }}>{message}</p>

          {isTeacherWithAllAccess ? (
            <p style={{ margin: '0.65rem 0 0', color: '#94a3b8' }}>
              You’re logged in as a teacher, so you should have access to all pages. If you’re seeing this, your account might not be set up as expected.
            </p>
          ) : null}

          <div style={{ marginTop: '1.1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button className="btn-gradient" onClick={() => navigate('/', { replace: true })}>
              Go Home
            </button>

            {allowedTeamId != null ? (
              <button className="btn-muted" onClick={() => navigate(`/team/${allowedTeamId}`, { replace: true })}>
                Go to my team
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

