import type { ComponentType, SVGProps } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import BookIcon from '../../assets/icons/book.svg?react'
import HomeIcon from '../../assets/icons/home.svg?react'
import Logo from '../../assets/icons/logo.svg?react'
import SettingsIcon from '../../assets/icons/settings.svg?react'
import WordsIcon from '../../assets/icons/words.svg?react'
import { useLibrary } from '../../library/LibraryContext'
import { ImportButton } from '../ImportButton/ImportButton'
import { DeviceSync } from '../Sync/DeviceSync'
import { WordDialog } from '../WordDialog/WordDialog'
import styles from './AppShell.module.css'

const NAV: { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { to: '/', label: 'Home', Icon: HomeIcon },
  { to: '/books', label: 'Books', Icon: BookIcon },
  { to: '/words', label: 'Words', Icon: WordsIcon },
  { to: '/settings', label: 'Settings', Icon: SettingsIcon },
]

export function AppShell() {
  const { library } = useLibrary()
  return (
    <div className={styles.shell}>
      <nav className={styles.sidebar} aria-label="Main">
        <Logo className={styles.logo} aria-hidden />
        {NAV.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={label}
            className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
          >
            <Icon className={styles.navIcon} aria-hidden />
            <span className={styles.navLabel}>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className={styles.main}>
        <header className={styles.topbar}>
          <LibrarySwitcher />
          <div className={styles.actions}>
            <DeviceSync />
            <ImportButton />
          </div>
        </header>
        {/* Keyed by library so per-page state (filters, scroll) resets on switch. */}
        <main className={styles.content} key={library.id}>
          <Outlet />
        </main>
      </div>
      <WordDialog />
    </div>
  )
}

function LibrarySwitcher() {
  const { library, libraries, select } = useLibrary()
  const navigate = useNavigate()
  return (
    <label className={styles.switcher}>
      <span className={styles.switcherLabel}>Library</span>
      <select
        className="select"
        value={library.id}
        onChange={(event) => {
          // Book and word ids belong to one library, so go back to Home.
          void select(Number(event.target.value)).then(() => navigate('/'))
        }}
      >
        {libraries.map((l) => (
          <option key={l.id} value={l.id}>
            {l.isDemo ? `${l.name} (sample)` : l.name}
          </option>
        ))}
      </select>
    </label>
  )
}
