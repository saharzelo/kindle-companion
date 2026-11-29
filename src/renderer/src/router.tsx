import { createHashRouter } from 'react-router'
import { AppShell } from './components/AppShell/AppShell'
import { RouteError } from './components/RouteError/RouteError'
import { LibraryProvider } from './library/LibraryContext'
import { BookPage } from './pages/Book/BookPage'
import { BooksPage } from './pages/Books/BooksPage'
import { HomePage } from './pages/Home/HomePage'
import { NotFoundPage } from './pages/NotFound/NotFoundPage'
import { SettingsPage } from './pages/Settings/SettingsPage'
import { WordsPage } from './pages/Words/WordsPage'

export const router = createHashRouter([
  {
    element: (
      <LibraryProvider>
        <AppShell />
      </LibraryProvider>
    ),
    errorElement: <RouteError />,
    children: [
      {
        // A pathless layout so a page that throws keeps the sidebar and top bar.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'books', element: <BooksPage /> },
          { path: 'books/:bookId', element: <BookPage /> },
          { path: 'words', element: <WordsPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
