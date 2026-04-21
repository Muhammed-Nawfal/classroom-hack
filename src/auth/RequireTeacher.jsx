import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

export default function RequireTeacher({ children }) {
  const { user } = useAuth()
  const location = useLocation()

  const role = user?.role ?? 'student'
  const teamId = user?.team_id ?? null
  const isTeacherWithAllAccess = role === 'teacher' && teamId == null

  if (!isTeacherWithAllAccess) {
    return (
      <Navigate
        to="/denied"
        replace
        state={{
          message: 'Teacher access only.',
          from: location,
        }}
      />
    )
  }

  return children
}

