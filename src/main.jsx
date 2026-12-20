import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'

import { AuthProvider } from './auth/auth.jsx'
import RequireAuth from './auth/RequireAuth'
import RequireTeamAccess from './auth/RequireTeamAccess.jsx'
import RequireTeacher from './auth/RequireTeacher.jsx'
import Home from './pages/Home'
import Login from './pages/Login'
import Denied from './pages/Denied'
import Teacher from './pages/Teacher'
import TeacherDemo from './pages/TeacherDemo'
import Learn from './pages/Learn'
import Team from './pages/Team'
import TeamMonitor from './pages/TeamMonitor'
import Submit from './pages/Submit'
import TeacherSubmissions from './pages/TeacherSubmissions'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/denied" element={<Denied />} />

          <Route
            path="/teacher"
            element={
              <RequireAuth>
                <RequireTeacher>
                  <Teacher />
                </RequireTeacher>
              </RequireAuth>
            }
          />
          <Route
            path="/teacher/demo"
            element={
              <RequireAuth>
                <RequireTeacher>
                  <TeacherDemo />
                </RequireTeacher>
              </RequireAuth>
            }
          />
          <Route path="/learn" element={<Learn />} />
          <Route
            path="/team/:id"
            element={
              <RequireAuth>
                <RequireTeamAccess>
                  <Team />
                </RequireTeamAccess>
              </RequireAuth>
            }
          />
          <Route
            path="/monitor/:id"
            element={
              <RequireAuth>
                <RequireTeamAccess>
                  <TeamMonitor />
                </RequireTeamAccess>
              </RequireAuth>
            }
          />
          <Route
            path="/monitor/:id/full"
            element={
              <RequireAuth>
                <RequireTeamAccess>
                  <TeamMonitor />
                </RequireTeamAccess>
              </RequireAuth>
            }
          />
          <Route
            path="/submit"
            element={
              <RequireAuth>
                <Submit />
              </RequireAuth>
            }
          />
          <Route
            path="/teacher-submissions"
            element={
              <RequireAuth>
                <RequireTeacher>
                  <TeacherSubmissions />
                </RequireTeacher>
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>
)
