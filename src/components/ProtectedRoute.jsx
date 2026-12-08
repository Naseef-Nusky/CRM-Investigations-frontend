import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const COMPANY_ROLES = ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS', 'INVESTIGATOR']

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Loading…
      </div>
    )
  }

  if (!user || !COMPANY_ROLES.includes(user.role) || user.organization?.isPlatform) {
    return <Navigate to="/login" replace />
  }

  return children
}
