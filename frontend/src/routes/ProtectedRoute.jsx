import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '../components/common/Spinner'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute() {
  const { isAuthenticated, initializing } = useAuth()
  const location = useLocation()

  if (initializing) {
    return <FullPageLoader label="Vérification de votre session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
