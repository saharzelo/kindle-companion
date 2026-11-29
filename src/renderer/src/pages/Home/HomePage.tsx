import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import type { LookupItem } from '../../../../shared/ipc-contract'
import { BookGrid } from '../../components/BookCard/BookCard'
import { DataTable, type Column } from '../../components/DataTable/DataTable'
import { ImportButton } from '../../components/ImportButton/ImportButton'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { EmptyState, QueryState } from '../../components/QueryState/QueryState'
import { Usage } from '../../components/Usage/Usage'
import { useWordDialog } from '../../components/WordDialog/useWordDialog'
import { useLibrary } from '../../library/LibraryContext'
import { formatDate, formatNumber, formatTime, localDay } from '../../lib/format'
import { booksQuery, lookupsInRangeQuery, statsQuery } from '../../lib/queries'
import page from '../page.module.css'
import styles from './HomePage.module.css'

const RECENT_BOOKS = 6

const sessionColumns: Column<LookupItem>[] = [
  {
    id: 'word',
    header: 'Word',
    width: '16%',
    cell: (l) => <span className={page.word}>{l.word}</span>,
  },
  { id: 'usage', header: 'Usage', cell: (l) => <Usage text={l.usage} word={l.word} /> },
  { id: 'book', header: 'Book', width: '24%', cell: (l) => l.bookTitle ?? 'Unknown book' },
  {
    id: 'time',
    header: 'Time',
    width: '10%',
    align: 'end',
    cell: (l) => formatTime(l.lookedUpAt),
  },
]

export function HomePage() {
  const { library, hasOwnLibrary } = useLibrary()
  const stats = useQuery(statsQuery(library.id))

  return (
    <>
      {library.isDemo && !hasOwnLibrary && (
        <div className={styles.banner}>
          <div>
            <p className={styles.bannerTitle}>You’re looking at a sample library.</p>
            <p className={page.muted}>
              Connect your Kindle over USB and import it to see your own lookups.
            </p>
          </div>
          <ImportButton primary />
        </div>
      )}
      <PageHeader title={library.name} subtitle="Your reading vocabulary at a glance" />
      <QueryState
        query={stats}
        isEmpty={(s) => s.lookupCount === 0}
        empty={
          <EmptyState title="No lookups yet" action={<ImportButton primary />}>
            Import from your Kindle to fill this library.
          </EmptyState>
        }
      >
        {(s) => (
          <>
            <dl className={styles.stats}>
              <Stat label="Books" value={formatNumber(s.bookCount)} />
              <Stat label="Words" value={formatNumber(s.wordCount)} />
              <Stat label="Lookups" value={formatNumber(s.lookupCount)} />
              <Stat label="Since" value={formatDate(s.firstLookupAt)} />
            </dl>
            <RecentBooks />
            {s.lastLookupAt !== null && <LatestSession at={s.lastLookupAt} />}
          </>
        )}
      </QueryState>
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.stat}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function RecentBooks() {
  const { library } = useLibrary()
  const books = useQuery(booksQuery(library.id))
  return (
    <section className={page.section}>
      <div className={page.sectionHeader}>
        <h2 className={page.sectionTitle}>Recently read</h2>
        <Link to="/books">All books</Link>
      </div>
      <QueryState query={books}>
        {(rows) => (
          <BookGrid books={rows.filter((b) => b.lookupCount > 0).slice(0, RECENT_BOOKS)} />
        )}
      </QueryState>
    </section>
  )
}

/** Every lookup from the local day of the newest one. */
function LatestSession({ at }: { at: number }) {
  const { library } = useLibrary()
  const { from, to } = localDay(at)
  const lookups = useQuery(lookupsInRangeQuery(library.id, from, to))
  const wordDialog = useWordDialog()
  return (
    <section className={page.section}>
      <div className={page.sectionHeader}>
        <h2 className={page.sectionTitle}>Last reading day · {formatDate(at)}</h2>
        <Link to="/words">All words</Link>
      </div>
      <QueryState query={lookups}>
        {(rows) => (
          <DataTable
            label="Lookups on the last reading day"
            rows={rows}
            columns={sessionColumns}
            getRowId={(l) => l.id}
            onRowActivate={(l) => wordDialog.open(l.stemNorm)}
            rowLabel={(l) => `Open ${l.word}`}
          />
        )}
      </QueryState>
    </section>
  )
}
