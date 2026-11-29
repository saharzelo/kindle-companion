import { useCallback } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

const PARAM = 'word'

interface DialogState {
  wordDialog?: boolean
}

/**
 * The word dialog lives in the `?word=` search param, so it opens over any page and Back
 * closes it.
 */
export function useWordDialog() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const word = params.get(PARAM)

  const open = useCallback(
    (stem: string) => {
      const opened = (location.state as DialogState | null)?.wordDialog
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.set(PARAM, stem)
          return next
        },
        // Moving between words inside the dialog doesn't stack history entries.
        { replace: Boolean(opened), state: { wordDialog: true } satisfies DialogState },
      )
    },
    [location.state, setParams],
  )

  const close = useCallback(() => {
    if ((location.state as DialogState | null)?.wordDialog) {
      void navigate(-1)
      return
    }
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete(PARAM)
        return next
      },
      { replace: true },
    )
  }, [location.state, navigate, setParams])

  return { word, open, close }
}
