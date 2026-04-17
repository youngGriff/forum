import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { changePassword } from '../../api/auth.api';
import { normalizeApiError } from '../../lib/apiErrors';
import { changePasswordSchema, ChangePasswordFormValues } from '../../schemas/authSchemas';
import { FormWrapper } from '../ui/form-wrapper/form-wrapper';
import { ValidationWrapper } from '../ui/validation-wrapper/validation-wrapper';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

export const SecuritySettingsSection = () => {
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      setPasswordError(null);
      setPasswordSuccess('Password changed. Other sessions will be signed out on refresh.');
      passwordForm.reset();
    },
    onError: (err) => {
      setPasswordSuccess(null);
      setPasswordError(normalizeApiError(err).message);
    },
  });

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">Security</p>
      <h2 className="mt-2 text-2xl font-semibold text-white">Change password</h2>
      <p className="mt-2 text-sm text-white/60">
        After a password change, refresh tokens are revoked for your account.
      </p>

      <FormWrapper form={passwordForm} scope="changePassword">
        <form
          className="mt-6 space-y-4"
          onSubmit={passwordForm.handleSubmit((values) => {
            setPasswordError(null);
            setPasswordSuccess(null);
            changePasswordMutation.mutate(values);
          })}
        >
          <div>
            <ValidationWrapper path="currentPassword">
              <label className="text-sm text-white/75">Current password</label>
              <Input
                className="mt-1"
                type="password"
                autoComplete="current-password"
                {...passwordForm.register('currentPassword')}
              />
            </ValidationWrapper>
          </div>

          <div>
            <ValidationWrapper path="newPassword">
              <label className="text-sm text-white/75">New password</label>
              <Input
                className="mt-1"
                type="password"
                autoComplete="new-password"
                {...passwordForm.register('newPassword')}
              />
            </ValidationWrapper>
          </div>

          <div>
            <ValidationWrapper path="confirmPassword">
              <label className="text-sm text-white/75">Confirm new password</label>
              <Input
                className="mt-1"
                type="password"
                autoComplete="new-password"
                {...passwordForm.register('confirmPassword')}
              />
            </ValidationWrapper>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={changePasswordMutation.isPending}>
              Update password
            </Button>
            {passwordSuccess ? (
              <p className="text-sm text-emerald-300">{passwordSuccess}</p>
            ) : null}
          </div>
          {passwordError ? <p className="text-sm text-red-400">{passwordError}</p> : null}
        </form>
      </FormWrapper>
    </section>
  );
};
