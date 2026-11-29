import { useRouteError } from 'react-router'
import { ErrorState } from '../QueryState/QueryState'

export function RouteError() {
  const error = useRouteError()
  console.error(error)
  return <ErrorState error={error} onRetry={() => window.location.reload()} />
}
