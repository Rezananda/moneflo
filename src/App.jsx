import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import DashboardRegistered from './pages/DashboardRegistered'
import TransactionsRegistered from './pages/TransactionsRegistered'
import ProfileRegistered from './pages/ProfileRegistered'
import UploadRegistered from './pages/UploadRegistered'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import TermsAndConditions from './pages/TermsAndConditions'
import Layout from './layouts/Layout'
import { ReportProvider } from './context/ReportContext'
import { getCurrentSession, isAnonymousUser } from './lib/auth'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function initAuth() {
      const currentSession = await getCurrentSession()
      setSession(currentSession)
      setLoading(false)
    }
    initAuth()
  }, [])

  if (loading) return null

  const isRegistered = session?.user && !isAnonymousUser(session.user)

  return (
    <ReportProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            {/* Redirect logged in users away from Home/Dashboard to DashboardRegistered */}
            <Route index element={isRegistered ? <Navigate to="/dashboard-registered" replace /> : <Home />} />
            <Route path="dashboard" element={isRegistered ? <Navigate to="/dashboard-registered" replace /> : <Dashboard />} />

            <Route path="terms-and-conditions" element={<TermsAndConditions />} />

            {/* Protected Routes */}
            <Route
              path="dashboard-registered"
              element={isRegistered ? <DashboardRegistered /> : <Navigate to="/signin" replace />}
            />
            <Route
              path="transactions-registered"
              element={isRegistered ? <TransactionsRegistered /> : <Navigate to="/signin" replace />}
            />
            <Route
              path="profile-registered"
              element={isRegistered ? <ProfileRegistered /> : <Navigate to="/signin" replace />}
            />
            <Route
              path="upload-registered"
              element={isRegistered ? <UploadRegistered /> : <Navigate to="/signin" replace />}
            />
          </Route>

          {/* Auth Routes - No Navbar */}
          <Route path="/signin" element={isRegistered ? <Navigate to="/dashboard-registered" replace /> : <SignIn />} />
          <Route path="/signup" element={isRegistered ? <Navigate to="/dashboard-registered" replace /> : <SignUp />} />
        </Routes>
      </Router>
    </ReportProvider>
  )
}

export default App
