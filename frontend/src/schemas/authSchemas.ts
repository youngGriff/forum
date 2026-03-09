import { z } from 'zod';

/*export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});*/

export const loginSchema = z.object({
  email: z.string(),
  password: z.string(),
});

export const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(50),
  password: z.string().min(8).max(100),
});

export const emailOnlySchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8).max(100),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type EmailOnlyFormValues = z.infer<typeof emailOnlySchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
