import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import type { LookupItem } from '../../../../shared/ipc-contract'
import { useLibrary } from '../../library/LibraryContext'
import { formatDateTime, plural } from '../../lib/format'
import { wordUsageQuery } from '../../lib/queries'
import { DataTable, type Column } from '../DataTable/DataTable'
import { Dialog } from '../Dialog/Dialog'
import { EmptyState, QueryState } from '../QueryState/QueryState'
import { Usage } from '../Usage/Usage'
import styles from './WordDialog.module.css'
import { useWordDialog } from './useWordDialog'

const columns: Column<LookupItem>[] = [
  {
    id: 'usage',
    header: 'Usage',
    cell: (l) => <Usage text={l.usage} word={l.word} />,
  },
  {
    id: 'book',
    header: 'Book',
    width: '28%',
    cell: (l) =>
      l.bookId === null ? (
        'Unknown book'
      ) : (
        <Link to={`/books/${l.bookId}`}>{l.bookTitle ?? 'Untitled'}</Link>
      ),
    sortValue: (l) => l.bookTitle,
  },
  {
    id: 'date',
    header: 'Looked up',
    width: '22%',
    cell: (l) => formatDateTime(l.lookedUpAt),
    sortValue: (l) => l.lookedUpAt,
    descFirst: true,
  },
]

/** Rendered once by the shell; shows the word in `?word=` for the current library. */
export function WordDialog() {
  const { word, close } = useWordDialog()
  if (!word) {
    return null
  }
  return <WordDialogContent key={word} word={word} onClose={close} />
}

function WordDialogContent({ word, onClose }: { word: string; onClose: () => void }) {
  const { library } = useLibrary()
  const query = useQuery(wordUsageQuery(library.id, word))
  const latest = query.data?.[0]
  const forms = [...new Set(query.data?.map((l) => l.word))]
  const books = new Set(query.data?.map((l) => l.bookId))

  return (
    <Dialog eyebrow="Word" title={latest?.word ?? word} onClose={onClose}>
      <QueryState
        query={query}
        isEmpty={(rows) => rows.length === 0}
        empty={<EmptyState title="No lookups of this word">It isn’t in {library.name}.</EmptyState>}
      >
        {(rows) => (
          <>
            <dl className={styles.facts}>
              <div>
                <dt>Looked up</dt>
                <dd>{plural(rows.length, 'time', 'times')}</dd>
              </div>
              <div>
                <dt>In</dt>
                <dd>{plural(books.size, 'book', 'books')}</dd>
              </div>
              <div>
                <dt>Last time</dt>
                <dd>{formatDateTime(rows[0]!.lookedUpAt)}</dd>
              </div>
              {forms.length > 1 && (
                <div>
                  <dt>Forms</dt>
                  <dd>{forms.join(', ')}</dd>
                </div>
              )}
            </dl>
            <DataTable
              label={`Lookups of ${word}`}
              rows={rows}
              columns={columns}
              getRowId={(l) => l.id}
            />
          </>
        )}
      </QueryState>
    </Dialog>
  )
}
