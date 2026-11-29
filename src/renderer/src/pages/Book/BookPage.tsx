import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import type { BookSummary, LookupItem } from '../../../../shared/ipc-contract'
import { BookCover } from '../../components/BookCover/BookCover'
import { DataTable, type Column } from '../../components/DataTable/DataTable'
import { EmptyState, QueryState } from '../../components/QueryState/QueryState'
import { Usage } from '../../components/Usage/Usage'
import { useWordDialog } from '../../components/WordDialog/useWordDialog'
import { useLibrary } from '../../library/LibraryContext'
import { formatDate, formatDateTime, formatNumber, languageName } from '../../lib/format'
import { bookLookupsQuery, bookQuery } from '../../lib/queries'
import { NotFoundPage } from '../NotFound/NotFoundPage'
import page from '../page.module.css'
import styles from './BookPage.module.css'

const columns: Column<LookupItem>[] = [
  {
    id: 'word',
    header: 'Word',
    width: '18%',
    cell: (l) => <span className={page.word}>{l.word}</span>,
    sortValue: (l) => l.word,
  },
  { id: 'usage', header: 'Usage', cell: (l) => <Usage text={l.usage} word={l.word} /> },
  {
    id: 'date',
    header: 'Looked up',
    width: '20%',
    cell: (l) => formatDateTime(l.lookedUpAt),
    sortValue: (l) => l.lookedUpAt,
    descFirst: true,
  },
]

export function BookPage() {
  const { library } = useLibrary()
  const bookId = Number(useParams().bookId)
  const valid = Number.isInteger(bookId) && bookId > 0
  const book = useQuery({ ...bookQuery(library.id, bookId), enabled: valid })

  if (!valid) {
    return <NotFoundPage what="book" />
  }
  return (
    <QueryState query={book}>
      {(data) => (data ? <BookDetails book={data} /> : <NotFoundPage what="book" />)}
    </QueryState>
  )
}

function BookDetails({ book }: { book: BookSummary }) {
  const { library } = useLibrary()
  const lookups = useQuery(bookLookupsQuery(library.id, book.id))
  const wordDialog = useWordDialog()

  return (
    <>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link to="/books">Books</Link> / <span>{book.title ?? 'Untitled'}</span>
      </nav>
      <header className={styles.header}>
        <BookCover asin={book.asin} hasCover={book.hasCover} title={book.title} size="lg" />
        <div className={styles.info}>
          <h1 className={styles.title}>{book.title ?? 'Untitled'}</h1>
          {book.authors && <p className={styles.authors}>{book.authors}</p>}
          <dl className={styles.facts}>
            <Fact label="Words" value={formatNumber(book.wordCount)} />
            <Fact label="Lookups" value={formatNumber(book.lookupCount)} />
            <Fact label="First lookup" value={formatDate(book.firstLookupAt)} />
            <Fact label="Last lookup" value={formatDate(book.lastLookupAt)} />
            {book.lang && <Fact label="Language" value={languageName(book.lang)} />}
          </dl>
          {book.wordCount > 0 && (
            <Link className="button" to={`/words?book=${book.id}`}>
              Show these words in Words
            </Link>
          )}
        </div>
      </header>
      <section className={page.section}>
        <div className={page.sectionHeader}>
          <h2 className={page.sectionTitle}>Lookups</h2>
        </div>
        <QueryState
          query={lookups}
          isEmpty={(rows) => rows.length === 0}
          empty={<EmptyState title="No lookups in this book" />}
        >
          {(rows) => (
            <DataTable
              label={`Lookups in ${book.title ?? 'this book'}`}
              rows={rows}
              columns={columns}
              getRowId={(l) => l.id}
              initialSort={{ columnId: 'date', direction: 'desc' }}
              onRowActivate={(l) => wordDialog.open(l.stemNorm)}
              rowLabel={(l) => `Open ${l.word}`}
            />
          )}
        </QueryState>
      </section>
    </>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
