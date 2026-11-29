import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { BookGrid } from '../../components/BookCard/BookCard'
import { ImportButton } from '../../components/ImportButton/ImportButton'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { EmptyState, QueryState } from '../../components/QueryState/QueryState'
import { useLibrary } from '../../library/LibraryContext'
import { plural } from '../../lib/format'
import { booksQuery } from '../../lib/queries'

export function BooksPage() {
  const { library } = useLibrary()
  const books = useQuery(booksQuery(library.id))
  const [filter, setFilter] = useState('')
  const needle = filter.trim().toLocaleLowerCase()

  return (
    <>
      <PageHeader
        title="Books"
        subtitle={books.data && plural(books.data.length, 'book', 'books')}
        actions={
          <input
            className="input"
            type="search"
            placeholder="Filter by title or author"
            aria-label="Filter books"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        }
      />
      <QueryState
        query={books}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <EmptyState title="No books yet" action={<ImportButton primary />}>
            Books show up here once you import from your Kindle.
          </EmptyState>
        }
      >
        {(rows) => {
          const shown = needle
            ? rows.filter((b) =>
                `${b.title ?? ''} ${b.authors ?? ''}`.toLocaleLowerCase().includes(needle),
              )
            : rows
          return shown.length ? (
            <BookGrid books={shown} />
          ) : (
            <EmptyState title="No matching books">Nothing matches “{filter.trim()}”.</EmptyState>
          )
        }}
      </QueryState>
    </>
  )
}
