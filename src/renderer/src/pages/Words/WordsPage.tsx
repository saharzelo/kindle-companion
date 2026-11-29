import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { WordFilter, WordListItem } from '../../../../shared/ipc-contract'
import { DataTable, type Column } from '../../components/DataTable/DataTable'
import { ImportButton } from '../../components/ImportButton/ImportButton'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { EmptyState, QueryState } from '../../components/QueryState/QueryState'
import { useWordDialog } from '../../components/WordDialog/useWordDialog'
import { useLibrary } from '../../library/LibraryContext'
import {
  formatDate,
  formatNumber,
  fromDateInput,
  languageName,
  localDay,
  plural,
} from '../../lib/format'
import { booksQuery, statsQuery, wordsQuery } from '../../lib/queries'
import page from '../page.module.css'
import styles from './WordsPage.module.css'

const SEARCH_DELAY_MS = 200

/** Filters live in the URL (`q`, `book`, `lang`, `from`, `to`), so Back and links keep them. */
function useFilterParams() {
  const [params, setParams] = useSearchParams()
  const set = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) {
          next.set(key, value)
        } else {
          next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  const clear = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const key of ['q', 'book', 'lang', 'from', 'to']) {
          next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  return { params, set, clear }
}

function toFilter(params: URLSearchParams): WordFilter {
  const filter: WordFilter = {}
  const q = params.get('q')?.trim()
  if (q) {
    filter.query = q
  }
  const book = Number(params.get('book'))
  if (Number.isInteger(book) && book > 0) {
    filter.bookId = book
  }
  const lang = params.get('lang')
  if (lang) {
    filter.lang = lang
  }
  const from = fromDateInput(params.get('from') ?? '')
  if (from !== null) {
    filter.from = from
  }
  const to = fromDateInput(params.get('to') ?? '')
  if (to !== null) {
    // The "to" date is inclusive.
    filter.to = localDay(to).to
  }
  return filter
}

export function WordsPage() {
  const { library } = useLibrary()
  const { params, set, clear } = useFilterParams()
  const filter = useMemo(() => toFilter(params), [params])
  const words = useQuery({
    ...wordsQuery(library.id, filter),
    placeholderData: keepPreviousData,
  })
  const stats = useQuery(statsQuery(library.id))
  const books = useQuery(booksQuery(library.id))
  const wordDialog = useWordDialog()
  const langs = stats.data?.langs ?? []
  const filtered = Object.keys(filter).length > 0

  const columns = useMemo((): Column<WordListItem>[] => {
    const cols: Column<WordListItem>[] = [
      {
        id: 'word',
        header: 'Word',
        cell: (w) => <span className={page.word}>{w.word}</span>,
        sortValue: (w) => w.word,
      },
    ]
    if (langs.length > 1) {
      cols.push({
        id: 'lang',
        header: 'Language',
        cell: (w) => languageName(w.lang),
        sortValue: (w) => languageName(w.lang),
      })
    }
    cols.push(
      {
        id: 'lookups',
        header: 'Lookups',
        align: 'end',
        cell: (w) => formatNumber(w.lookupCount),
        sortValue: (w) => w.lookupCount,
        descFirst: true,
      },
      {
        id: 'books',
        header: 'Books',
        align: 'end',
        cell: (w) => formatNumber(w.bookCount),
        sortValue: (w) => w.bookCount,
        descFirst: true,
      },
      {
        id: 'first',
        header: 'First looked up',
        align: 'end',
        cell: (w) => formatDate(w.firstLookupAt),
        sortValue: (w) => w.firstLookupAt,
        descFirst: true,
      },
      {
        id: 'last',
        header: 'Last looked up',
        align: 'end',
        cell: (w) => formatDate(w.lastLookupAt),
        sortValue: (w) => w.lastLookupAt,
        descFirst: true,
      },
    )
    return cols
  }, [langs.length])

  if (stats.data?.lookupCount === 0) {
    return (
      <>
        <PageHeader title="Words" />
        <EmptyState title="No words yet" action={<ImportButton primary />}>
          Every word you look up on your Kindle shows up here after an import.
        </EmptyState>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Words"
        subtitle={words.data && plural(words.data.length, 'word', 'words')}
      />
      <div className={styles.filters} role="search">
        <SearchBox initial={params.get('q') ?? ''} onSearch={(q) => set('q', q)} />
        <select
          className="select"
          aria-label="Book"
          value={filter.bookId ?? ''}
          onChange={(e) => set('book', e.target.value)}
        >
          <option value="">All books</option>
          {books.data?.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title ?? 'Untitled'}
            </option>
          ))}
        </select>
        {langs.length > 1 && (
          <select
            className="select"
            aria-label="Language"
            value={filter.lang ?? ''}
            onChange={(e) => set('lang', e.target.value)}
          >
            <option value="">All languages</option>
            {langs.map((l) => (
              <option key={l} value={l}>
                {languageName(l)}
              </option>
            ))}
          </select>
        )}
        <div className={styles.dates}>
          <label className={styles.date}>
            <span>From</span>
            <input
              className="input"
              type="date"
              value={params.get('from') ?? ''}
              onChange={(e) => set('from', e.target.value)}
            />
          </label>
          <label className={styles.date}>
            <span>To</span>
            <input
              className="input"
              type="date"
              value={params.get('to') ?? ''}
              onChange={(e) => set('to', e.target.value)}
            />
          </label>
        </div>
        {filtered && (
          <button type="button" className="link-button" onClick={clear}>
            Clear filters
          </button>
        )}
      </div>
      <QueryState query={words}>
        {(rows) => (
          <div className={words.isPlaceholderData ? styles.stale : undefined}>
            <DataTable
              label="Words"
              rows={rows}
              columns={columns}
              getRowId={(w) => w.stemNorm}
              initialSort={{ columnId: 'last', direction: 'desc' }}
              onRowActivate={(w) => wordDialog.open(w.stemNorm)}
              rowLabel={(w) => `Open ${w.word}`}
              emptyMessage={filtered ? 'No words match these filters.' : 'No words yet.'}
            />
          </div>
        )}
      </QueryState>
    </>
  )
}

/** Keeps typing local and only updates the URL (and the query) after a short pause. */
function SearchBox({ initial, onSearch }: { initial: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(initial)
  const [prevInitial, setPrevInitial] = useState(initial)
  if (initial !== prevInitial) {
    // The URL changed from outside (Clear filters, Back).
    setPrevInitial(initial)
    setText(initial)
  }
  const onSearchRef = useRef(onSearch)
  useEffect(() => {
    onSearchRef.current = onSearch
  })
  useEffect(() => {
    if (text === initial) {
      return
    }
    const timer = setTimeout(() => onSearchRef.current(text), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text, initial])

  return (
    <input
      className={`input ${styles.search}`}
      type="search"
      placeholder="Search words"
      aria-label="Search words"
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  )
}
