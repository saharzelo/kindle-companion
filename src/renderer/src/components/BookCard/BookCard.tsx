import { Link } from 'react-router'
import type { BookSummary } from '../../../../shared/ipc-contract'
import { plural } from '../../lib/format'
import { BookCover } from '../BookCover/BookCover'
import styles from './BookCard.module.css'

export function BookCard({ book }: { book: BookSummary }) {
  return (
    <Link to={`/books/${book.id}`} className={styles.card}>
      <BookCover asin={book.asin} hasCover={book.hasCover} title={book.title} />
      <span className={styles.title}>{book.title ?? 'Untitled'}</span>
      {book.authors && <span className={styles.authors}>{book.authors}</span>}
      <span className={styles.meta}>{plural(book.wordCount, 'word', 'words')}</span>
    </Link>
  )
}

export function BookGrid({ books }: { books: readonly BookSummary[] }) {
  return (
    <ul className={styles.grid}>
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} />
        </li>
      ))}
    </ul>
  )
}
