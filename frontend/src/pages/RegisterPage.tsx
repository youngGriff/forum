import { useMemo, useState } from 'react';
import { SubmitErrorHandler, SubmitHandler, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, RegisterFormValues } from '../schemas/authSchemas';
import { registerUser } from '../api/auth.api';
import { Link } from 'react-router-dom';
import { FormWrapper } from '../components/ui/form-wrapper/form-wrapper.tsx';
import { ValidationWrapper } from '../components/ui/validation-wrapper/validation-wrapper.tsx';
import { normalizeApiError } from '../lib/apiErrors';
import { errorValidationStore } from '../store/errorValidationStore.ts';

export const RegisterPage = () => {
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const validationRootError = errorValidationStore((state) => {
    const scopedErrors = state.errorsByScope.register;
    if (!scopedErrors) return null;
    const root = (scopedErrors as Record<string, unknown>)['_root'];
    return Array.isArray(root) && root.length > 0 ? String(root[0]) : null;
  });
  const resendVerificationLink = useMemo(() => {
    if (!registeredEmail) {
      return '/resend-verification';
    }
    return `/resend-verification?email=${encodeURIComponent(registeredEmail)}`;
  }, [registeredEmail]);

  const onValid: SubmitHandler<RegisterFormValues> = (values) => {
    setFormError(null);
    setSuccessMessage(null);
    setRegisteredEmail(null);
    return registerUser(values)
      .then(() => {
        setRegisteredEmail(values.email.trim());
        setSuccessMessage('Registration successful. Check your email for a verification link.');
      })
      .catch((err) => {
        const parsed = normalizeApiError(err);
        if (Object.keys(parsed.fieldErrors).length === 0) {
          setFormError(parsed.message);
        }
      });
  };

  const onInvalid: SubmitErrorHandler<RegisterFormValues> = () => {
    setRegisteredEmail(null);
    setFormError('Check highlighted fields.');
  };

  return (
    <FormWrapper form={form} scope="register">
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#12151d]/90 p-6 shadow-[0_24px_90px_-40px_rgba(34,211,238,0.45)] backdrop-blur">
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/90">Forum</p>
          <h1 className="mt-2 text-3xl font-semibold">Create account</h1>
          <p className="mt-2 text-sm text-white/60">Start your forum profile in under a minute.</p>

          <form onSubmit={handleSubmit(onValid, onInvalid)} className="mt-6">
            <div>
              <ValidationWrapper path="email">
                <label className="text-sm text-white/75">Email</label>
                <input
                  className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                />
              </ValidationWrapper>
            </div>

            <div className="mt-2">
              <ValidationWrapper path="username">
                <label className="text-sm text-white/75">Username</label>
                <input
                  className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                  type="text"
                  autoComplete="username"
                  {...register('username')}
                />
              </ValidationWrapper>
            </div>

            <div className="mt-2">
              <ValidationWrapper path="password">
                <label className="text-sm text-white/75">Password</label>
                <input
                  className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                />
              </ValidationWrapper>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-4 w-full rounded-lg bg-cyan-300 px-3 py-2 font-medium text-[#071018] transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Create account
            </button>

            {(formError ?? validationRootError) && (
              <p className="mt-2 text-sm text-red-400">{formError ?? validationRootError}</p>
            )}
            {successMessage && (
              <div className="mt-2 space-y-2">
                <p className="text-sm text-emerald-300">{successMessage}</p>
                <Link
                  className="inline-flex text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
                  to={resendVerificationLink}
                >
                  Resend verification email
                </Link>
              </div>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-white/60">
            Already registered?{' '}
            <Link className="font-medium text-cyan-300 hover:text-cyan-200" to="/login">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </FormWrapper>
  );
};
