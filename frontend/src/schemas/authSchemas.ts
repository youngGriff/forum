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

export const accountProfileSettingsSchema = z.object({
  username: z.string().min(3).max(50),
  avatarUrl: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => value === '' || /^https?:\/\//.test(value), {
      message: 'Avatar URL must start with http:// or https://',
    }),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8).max(100),
    newPassword: z.string().min(8).max(100),
    confirmPassword: z.string().min(8).max(100),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type EmailOnlyFormValues = z.infer<typeof emailOnlySchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type AccountProfileSettingsFormValues = z.infer<typeof accountProfileSettingsSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
