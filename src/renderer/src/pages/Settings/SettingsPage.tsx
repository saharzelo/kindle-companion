import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import type {
  DeviceInfo,
  DeviceState,
  LibrarySummary,
  Theme,
} from '../../../../shared/ipc-contract'
import { ConfirmDialog } from '../../components/Dialog/Dialog'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { QueryState } from '../../components/QueryState/QueryState'
import { useLibrary } from '../../library/LibraryContext'
import { formatDateTime, plural } from '../../lib/format'
import { errorMessage, invoke } from '../../lib/ipc'
import { devicesQuery, themeQuery } from '../../lib/queries'
import page from '../page.module.css'
import styles from './SettingsPage.module.css'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <LibrariesSection />
      <DevicesSection />
      <AppearanceSection />
    </>
  )
}

function LibrariesSection() {
  const { libraries } = useLibrary()
  return (
    <section>
      <div className={page.sectionHeader}>
        <h2 className={page.sectionTitle}>Libraries</h2>
      </div>
      <p className={`${page.muted} ${styles.intro}`}>
        A library keeps the lookups of one or more Kindles. Imports go into the library you’re
        viewing and only add what’s new.
      </p>
      <ul className={styles.libraries}>
        {libraries.map((l) => (
          <LibraryRow key={l.id} library={l} />
        ))}
      </ul>
      <CreateLibrary />
    </section>
  )
}

function LibraryRow({ library }: { library: LibrarySummary }) {
  const { library: active, select } = useLibrary()
  const queryClient = useQueryClient()
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(library.name)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const rename = useMutation({
    mutationFn: (newName: string) => invoke('libraries:rename', library.id, newName),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['libraries:list'] })
      setRenaming(false)
    },
  })
  const remove = useMutation({
    mutationFn: () => invoke('libraries:delete', library.id),
    onSuccess: async () => {
      // Main picks a new active library when the active one is deleted.
      await queryClient.invalidateQueries()
      setConfirmDelete(false)
    },
  })

  function onRename(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed === library.name) {
      setRenaming(false)
      return
    }
    rename.mutate(trimmed)
  }

  const isActive = library.id === active.id
  return (
    <li className={styles.library}>
      <div className={styles.libraryInfo}>
        {renaming ? (
          <form className={styles.inlineForm} onSubmit={onRename}>
            <input
              className="input"
              aria-label="Library name"
              value={name}
              maxLength={64}
              autoFocus
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit" className="button button-primary" disabled={rename.isPending}>
              Save
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setRenaming(false)
                setName(library.name)
                rename.reset()
              }}
            >
              Cancel
            </button>
          </form>
        ) : (
          <p className={styles.libraryName}>
            {library.name}
            {library.isDemo && <span className={styles.badge}>Sample · read-only</span>}
            {isActive && <span className={styles.badge}>Viewing</span>}
          </p>
        )}
        <p className={page.muted}>
          {plural(library.bookCount, 'book', 'books')} ·{' '}
          {plural(library.wordCount, 'word', 'words')} ·{' '}
          {library.isDemo
            ? 'Sample data'
            : library.lastSyncAt
              ? `Last import ${formatDateTime(library.lastSyncAt)}`
              : 'Never imported'}
        </p>
        {rename.isError && (
          <p className={styles.error} role="alert">
            {errorMessage(rename.error)}
          </p>
        )}
      </div>
      <div className={styles.libraryActions}>
        {!isActive && (
          <button type="button" className="button" onClick={() => void select(library.id)}>
            Open
          </button>
        )}
        {!library.isDemo && !renaming && (
          <>
            <button type="button" className="button" onClick={() => setRenaming(true)}>
              Rename
            </button>
            <button
              type="button"
              className="button button-danger"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          </>
        )}
      </div>
      {confirmDelete && (
        <ConfirmDialog
          title={`Delete “${library.name}”?`}
          confirmLabel="Delete library"
          danger
          busy={remove.isPending}
          error={remove.isError ? errorMessage(remove.error) : undefined}
          onConfirm={() => remove.mutate()}
          onCancel={() => {
            setConfirmDelete(false)
            remove.reset()
          }}
        >
          <p>
            This removes {plural(library.wordCount, 'word', 'words')} and every lookup in this
            library. It can’t be undone, but you can import from your Kindle again.
          </p>
        </ConfirmDialog>
      )}
    </li>
  )
}

function CreateLibrary() {
  const { select } = useLibrary()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const create = useMutation({
    mutationFn: (newName: string) => invoke('libraries:create', newName),
    onSuccess: async (library) => {
      await queryClient.invalidateQueries({ queryKey: ['libraries:list'] })
      // Open it, so the next import goes into it.
      await select(library.id)
      setName('')
    },
  })

  return (
    <form
      className={styles.createForm}
      onSubmit={(event) => {
        event.preventDefault()
        create.mutate(name.trim())
      }}
    >
      <input
        className="input"
        placeholder="New library name"
        aria-label="New library name"
        value={name}
        maxLength={64}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit" className="button" disabled={!name.trim() || create.isPending}>
        Create library
      </button>
      {create.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(create.error)}
        </p>
      )}
    </form>
  )
}

const STATE_LABEL: Record<DeviceState, string> = {
  connected: 'Connected',
  disconnected: 'Not connected',
  reselect: 'Pick it again with Import',
}

function DevicesSection() {
  const devices = useQuery(devicesQuery)
  return (
    <section className={page.section}>
      <div className={page.sectionHeader}>
        <h2 className={page.sectionTitle}>Devices</h2>
      </div>
      <p className={`${page.muted} ${styles.intro}`}>
        Kindles you’ve imported from are remembered. Plug one in with a USB cable and use Sync in
        the top bar to add its new lookups. Lookback reads the Vocabulary Builder on Kindle
        e-readers only: the Kindle reading apps for PC, Mac and phones aren’t supported, and neither
        are the Kindle Scribe and the 2024 Kindles, which connect over MTP and hide that data.
      </p>
      <QueryState
        query={devices}
        isEmpty={(o) => o.devices.length === 0}
        empty={<p className={page.muted}>No devices yet. Import from your Kindle to add one.</p>}
      >
        {(overview) => (
          <ul className={styles.libraries}>
            {overview.devices.map((d) => (
              <DeviceRow key={d.id} device={d} />
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  )
}

function DeviceRow({ device }: { device: DeviceInfo }) {
  const queryClient = useQueryClient()
  const forget = useMutation({
    mutationFn: () => invoke('devices:forget', device.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: devicesQuery.queryKey }),
  })
  return (
    <li className={styles.library}>
      <div className={styles.libraryInfo}>
        <p className={styles.libraryName}>
          {device.label}
          <span className={device.state === 'reselect' ? styles.badgeWarning : styles.badge}>
            {STATE_LABEL[device.state]}
          </span>
        </p>
        <p className={page.muted}>
          Syncs into {device.libraryName} ·{' '}
          {device.lastSyncAt ? `Last sync ${formatDateTime(device.lastSyncAt)}` : 'Never synced'}
        </p>
        {forget.isError && (
          <p className={styles.error} role="alert">
            {errorMessage(forget.error)}
          </p>
        )}
      </div>
      <div className={styles.libraryActions}>
        <button
          type="button"
          className="button"
          disabled={forget.isPending}
          title="Its lookups stay in the library."
          onClick={() => forget.mutate()}
        >
          Forget
        </button>
      </div>
    </li>
  )
}

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function AppearanceSection() {
  const queryClient = useQueryClient()
  const theme = useQuery(themeQuery)
  const setTheme = useMutation({
    mutationFn: (value: Theme) => invoke('app:setTheme', value),
    onSuccess: (_data, value) => queryClient.setQueryData(themeQuery.queryKey, value),
  })

  return (
    <section className={page.section}>
      <div className={page.sectionHeader}>
        <h2 className={page.sectionTitle}>Appearance</h2>
      </div>
      <QueryState query={theme}>
        {(current) => (
          <fieldset className={styles.themes}>
            <legend className="visually-hidden">Theme</legend>
            {THEMES.map((t) => (
              <label key={t.value} className={styles.themeOption}>
                <input
                  type="radio"
                  name="theme"
                  value={t.value}
                  checked={current === t.value}
                  onChange={() => setTheme.mutate(t.value)}
                />
                {t.label}
              </label>
            ))}
          </fieldset>
        )}
      </QueryState>
      {setTheme.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(setTheme.error)}
        </p>
      )}
    </section>
  )
}
