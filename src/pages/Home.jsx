import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const pages = [
  { to: '/teacher', title: 'Teacher', icon: '🎛️' },
  { to: '/learn', title: 'Learn', icon: '📚' },
  { to: '/submit', title: 'Submit ZIP', icon: '📦' },
]

const teams = [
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

export default function Home() {
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuth()
  const isTeacherWithAllAccess = (user?.role ?? 'student') === 'teacher' && (user?.team_id ?? null) == null
  const userTeamId = typeof user?.team_id === 'number' ? user.team_id : user?.team_id != null ? Number(user.team_id) : null

  return (
    <div className="game-bg">
      <div className="content-layer" style={{ maxWidth: '1080px', margin: '0 auto', padding: '3rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {!isAuthenticated ? (
              <button className="btn-gradient" onClick={() => navigate('/login')}>
                Login
              </button>
            ) : (
              <button className="btn-muted" onClick={logout}>
                Logout
              </button>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(40px, 9vw, 84px)',
              lineHeight: 1.02,
              fontWeight: 900,
              background: 'linear-gradient(90deg, #6366f1, #06b6d4)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              fontFamily: 'Times New Roman',
              fontWeight: 'bold',
              fontVariant: 'small-caps',
            }}
          >
            HTML/CSS Party
          </h1>
          <p style={{ margin: '0.85rem 0 1.2rem', color: '#cbd5e1', fontSize: 'clamp(18px, 2.4vw, 24px)', fontWeight: 600 }}>
            Let&apos;s build something amazing 🚀
          </p>
        </div>

        <div style={{ height: '3px', borderRadius: '999px', background: 'linear-gradient(90deg, rgba(99,102,241,0.85), rgba(6,182,212,0.85), rgba(245,158,11,0.85))', boxShadow: '0 0 20px rgba(99,102,241,0.7)', marginBottom: '2rem' }} />

        <h2 style={{ margin: '0 0 0.75rem', fontSize: '20px', color: '#e2e8f0' }}>Choose Your Station</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2.2rem' }}>
          {pages.map(page => (
            <Link
              key={page.to}
              to={page.to}
              className="glass-panel"
              style={{
                display: 'block',
                padding: '1.2rem',
                textDecoration: 'none',
                color: '#f8fafc',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-3px)'
                e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.75)'
                e.currentTarget.style.boxShadow = '0 0 0 1px rgba(99, 102, 241, 0.5), 0 0 24px rgba(99, 102, 241, 0.45)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.borderColor = 'rgba(148, 163, 184, 0.2)'
                e.currentTarget.style.boxShadow = '0 14px 38px rgba(5, 8, 22, 0.45)'
              }}
            >
              <p style={{ margin: '0 0 0.45rem', fontSize: '22px', fontWeight: 800 }}>
                {page.icon} {page.title}
              </p>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '14px' }}>{page.description}</p>
            </Link>
          ))}
        </div>

        <h2 style={{ margin: '0 0 0.8rem', fontSize: '20px', color: '#e2e8f0' }}>Team Character Select</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.95rem' }}>
          {teams.map(team => {
            const canAccessThisTeam =
              !isAuthenticated || isTeacherWithAllAccess || (userTeamId != null && Number(team.id) === Number(userTeamId))

            const cardStyle = {
              position: 'relative',
              display: 'block',
              background: team.gradient,
              color: 'white',
              borderRadius: '14px',
              padding: '1rem',
              textDecoration: 'none',
              overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.24)',
              boxShadow: '0 16px 36px rgba(15, 23, 42, 0.46)',
            }

            if (canAccessThisTeam) {
              return (
                <Link key={team.id} to={`/team/${team.id}`} style={cardStyle}>
                  <span
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(120deg, rgba(255,255,255,0.38), transparent 35%, transparent 60%, rgba(255,255,255,0.18))',
                      pointerEvents: 'none',
                    }}
                  />
                  <span style={{ position: 'relative', display: 'block', fontSize: '22px', fontWeight: 900 }}>{team.name}</span>
                  <span style={{ position: 'relative', display: 'block', fontSize: '13px', opacity: 0.9, marginTop: '4px' }}>
                    Enter workspace →
                  </span>
                </Link>
              )
            }

            return (
              <div
                key={team.id}
                className="glass-panel"
                style={{
                  ...cardStyle,
                  background: 'rgba(18, 18, 42, 0.55)',
                  borderColor: 'rgba(148, 163, 184, 0.2)',
                  opacity: 0.72,
                  boxShadow: '0 14px 38px rgba(5, 8, 22, 0.45)',
                }}
                title="Locked to your assigned team"
              >
                <span style={{ position: 'relative', display: 'block', fontSize: '22px', fontWeight: 900 }}>
                  🔒 {team.name}
                </span>
                <span style={{ position: 'relative', display: 'block', fontSize: '13px', opacity: 0.9, marginTop: '4px' }}>
                  Locked
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
