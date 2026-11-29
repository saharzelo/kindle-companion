import { z } from 'zod'

export const id = z.number().int().positive()
export const timestamp = z.number().int().nonnegative()
export const name = z.string().max(256)
export const term = z.string().max(100)
