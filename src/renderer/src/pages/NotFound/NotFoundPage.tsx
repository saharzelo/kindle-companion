import { Link } from 'react-router'
import { EmptyState } from '../../components/QueryState/QueryState'

export function NotFoundPage({ what = 'page' }: { what?: string }) {
  return (
    <EmptyState
      title={`This ${what} doesn’t exist`}
      action={
        <Link className="button" to="/">
          Go home
        </Link>
      }
    >
      It may have been removed, or it belongs to another library.
    </EmptyState>
  )
}
