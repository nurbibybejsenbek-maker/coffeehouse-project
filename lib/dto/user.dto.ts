import { z } from 'zod'

export const updateUserRoleSchema = z.object({
  role: z.enum(['ADMIN', 'STAFF', 'COOK', 'WAITER']).optional(),
  position: z.string().optional(),
  salary: z.number().min(0).optional(),
  workStart: z.string().optional(),
  workEnd: z.string().optional(),
})

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>

