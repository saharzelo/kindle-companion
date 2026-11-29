import { useState } from 'react'
import styles from './BookCover.module.css'

interface BookCoverProps {
  asin: string | null
  hasCover: boolean
  title: string | null
  size?: 'md' | 'lg'
}

/** The cached cover over cover://, or a lettered tile when there is none. */
export function BookCover({ asin, hasCover, title, size = 'md' }: BookCoverProps) {
  const [failed, setFailed] = useState(false)
  const className = `${styles.cover} ${size === 'lg' ? styles.large : ''}`
  if (asin && hasCover && !failed) {
    return (
      <img
        className={className}
        src={`cover://book/${encodeURIComponent(asin)}`}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <div className={`${className} ${styles.placeholder}`} aria-hidden>
      {(title ?? '?').trim().charAt(0).toUpperCase() || '?'}
    </div>
  )
}
