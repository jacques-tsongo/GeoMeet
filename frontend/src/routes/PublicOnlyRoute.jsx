import { Navigate, Outlet } from 'react-router-dom'
import { FullPageLoader } from '../components/common/Spinner'
import { useAuth } from '../hooks/useAuth'

export function PublicOnlyRoute() {
  const { isAuthenticated, initializing } = useAuth()

  if (initializing) {
    return <FullPageLoader label="Chargement de votre session..." />
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
