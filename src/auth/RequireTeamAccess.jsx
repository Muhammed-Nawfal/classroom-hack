import { Navigate, useLocation, useParams } from 'react-router-dom'
import { useAuth } from './useAuth'

export default function RequireTeamAccess({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  const { id } = useParams()

  const routeTeamId = Number(id)
  const userTeamId = user?.team_id ?? null
  const role = user?.role ?? 'student'

  const isTeacherWithAllAccess = role === 'teacher' && userTeamId == null

  if (isTeacherWithAllAccess) return children

  // If student has no team assigned, they can't access team-specific pages.
  if (userTeamId == null || Number.isNaN(routeTeamId)) {
    return (
      <Navigate
        to="/denied"
        replace
        state={{
          message: 'Your account is not assigned to a team yet.',
          from: location,
        }}
      />
    )
  }

  if (routeTeamId !== Number(userTeamId)) {
    return (
      <Navigate
        to="/denied"
        replace
        state={{
          message: 'You can only access your assigned team page.',
          from: location,
          allowedTeamId: Number(userTeamId),
        }}
      />
    )
  }

  return children
}

