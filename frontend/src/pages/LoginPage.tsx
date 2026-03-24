import { useState } from 'react';
import { SubmitErrorHandler, SubmitHandler, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginFormValues } from '../schemas/authSchemas';
import { loginUser } from '../api/auth.api';
import { authStore } from '../store/authStore';
import { Link, useNavigate } from 'react-router-dom';
import { ValidationWrapper } from '../components/ui/validation-wrapper/validation-wrapper.tsx';
import { FormWrapper } from '../components/ui/form-wrapper/form-wrapper.tsx';
import { normalizeApiError } from '../lib/apiErrors';
import { errorValidationStore } from '../store/errorValidationStore.ts';
import { applyAuthPayload, resetBootstrapCurrentUser } from '../lib/auth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

export const LoginPage = () => {
  const navigate = useNavigate();
  const setAuth = authStore((s) => s.setAuth);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const validationRootError = errorValidationStore((state) => {
    const scopedErrors = state.errorsByScope.login;
    if (!scopedErrors) return null;
    const root = (scopedErrors as Record<string, unknown>)['_root'];
    return Array.isArray(root) && root.length > 0 ? String(root[0]) : null;
  });

  const onValid: SubmitHandler<LoginFormValues> = (values) => {
    setFormError(null);
    return loginUser(values)
      .then((result) => {
        resetBootstrapCurrentUser();
        applyAuthPayload(setAuth, result.data);
        navigate('/');
      })
      .catch((err) => {
        const parsed = normalizeApiError(err);
        if (parsed.code === 'EMAIL_NOT_VERIFIED') {
          navigate(`/resend-verification?email=${encodeURIComponent(values.email.trim())}`);
          return;
        }
        if (Object.keys(parsed.fieldErrors).length === 0) {
          setFormError(parsed.message);
        }
      });
  };

  const onInvalid: SubmitErrorHandler<LoginFormValues> = () => {
    setFormError('Check highlighted fields.');
  };

  return (
    <FormWrapper form={form} scope="login">
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#12151d]/90 p-6 shadow-[0_24px_90px_-40px_rgba(34,211,238,0.45)] backdrop-blur">
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/90">Forum</p>
          <h1 className="mt-2 text-3xl font-semibold">Sign in</h1>
          <p className="mt-2 text-sm text-white/60">Use your account credentials to continue.</p>

          <form onSubmit={handleSubmit(onValid, onInvalid)} className="mt-6">
            <div>
              <ValidationWrapper path="email">
                <label className="text-sm text-white/75">Email</label>
                <Input
                  className="mt-1"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                />
              </ValidationWrapper>
            </div>

            <div className="mt-2">
              <ValidationWrapper path="password">
                <label className="text-sm text-white/75">Password</label>
                <Input
                  className="mt-1"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                />
              </ValidationWrapper>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="mt-4 w-full"
            >
              Sign in
            </Button>

            {(formError ?? validationRootError) && (
              <p className="mt-2 text-sm text-red-400">{formError ?? validationRootError}</p>
            )}
          </form>

          <div className="mt-4 flex items-center justify-between text-sm">
            <Link className="text-white/60 hover:text-cyan-200" to="/forgot-password">
              Forgot password?
            </Link>
            <Link className="text-white/60 hover:text-cyan-200" to="/resend-verification">
              Resend verification
            </Link>
          </div>

          <p className="mt-6 text-center text-sm text-white/60">
            No account yet?{' '}
            <Link className="font-medium text-cyan-300 hover:text-cyan-200" to="/register">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </FormWrapper>
  );
};
