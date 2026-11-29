import { z } from 'zod'

export const id = z.number().int().positive()
export const timestamp = z.number().int().nonnegative()
export const name = z.string().max(256)
export const term = z.string().max(100)

export const wordFilter = z
  .object({
    query: term.optional(),
    bookId: id.optional(),
    lang: z.string().max(32).optional(),
    from: timestamp.optional(),
    to: timestamp.optional(),
  })
  .strict()

export const theme = z.enum(['system', 'light', 'dark'])
