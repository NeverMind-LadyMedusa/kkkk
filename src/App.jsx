import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Gallery from './pages/Gallery'
import Upload from './pages/Upload'
import Search from './pages/Search'
import Tags from './pages/Tags'
import './App.css'

function ProtectedRoute({ children }) {
  const { session, loading } = useAuth()

  if (loading) return <div className="loading-screen">Loading...</div>
  if (!session) return <Navigate to="/login" replace />

  return (
    <>
      <Navbar />
      <main className="main-content">{children}</main>
    </>
  )
}

function AuthRoute({ children }) {
  const { session, loading } = useAuth()

  if (loading) return <div className="loading-screen">Loading...</div>
  if (session) return <Navigate to="/" replace />

  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
      <Route path="/" element={<ProtectedRoute><Gallery /></ProtectedRoute>} />
      <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
      <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
      <Route path="/tags" element={<ProtectedRoute><Tags /></ProtectedRoute>} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
