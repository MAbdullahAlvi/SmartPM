import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Layout from './components/common/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import KanbanBoard from './pages/KanbanBoard'
import Teams from './pages/Teams'
import Profile from './pages/Profile'
import Activities from './pages/Activities'
import WorkConfig from './pages/WorkConfig'
import Timesheet from './pages/Timesheet'

function Loader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Loader />
  return user ? children : <Navigate to="/login" replace />
}
function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Loader />
  return !user ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" toastOptions={{ duration: 3500, style: { borderRadius: '12px', fontSize: '14px' } }} />
          <Routes>
            <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard"           element={<Dashboard />} />
              <Route path="projects"            element={<Projects />} />
              <Route path="projects/:id"        element={<ProjectDetail />} />
              <Route path="projects/:id/kanban" element={<KanbanBoard />} />
              <Route path="teams"               element={<Teams />} />
              <Route path="activities"          element={<Activities />} />
              <Route path="profile"             element={<Profile />} />
              <Route path="work-config"         element={<WorkConfig />} />
              <Route path="timesheet"           element={<Timesheet />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
