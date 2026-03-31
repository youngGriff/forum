import { api } from './client';
import {
  AccountSavedPostsResponse,
  AccountSubscriptionsResponse,
  AccountProfileResponse,
  AuthResponse,
  AvatarUploadResponse,
  ChangePasswordResponse,
  MessageResponse,
  RegisterResponse,
  ResetPasswordResponse,
  VerifyEmailResponse,
} from './types';

export type RegisterInput = {
  email: string;
  username: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type VerifyEmailInput = {
  token: string;
};

export type RequestPasswordResetInput = {
  email: string;
};

export type ResetPasswordInput = {
  token: string;
  password: string;
};

export type UpdateAccountProfileInput = {
  username: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export const registerUser = async (input: RegisterInput) => {
  const { data } = await api.post<RegisterResponse>('auth/register', input, {
    validationScope: 'register',
  });
  return data;
};

export const loginUser = async (input: LoginInput) => {
  const { data } = await api.post<AuthResponse>('auth/login', input, {
    validationScope: 'login',
  });
  return data;
};

export const refreshSession = async () => {
  const { data } = await api.post<AuthResponse>('auth/refresh');
  return data;
};

export const getCurrentUser = async () => {
  const { data } = await api.get<AuthResponse>('me');
  return data;
};

export const getAccountProfile = async () => {
  const { data } = await api.get<AccountProfileResponse>('account');
  return data;
};

export const getAccountSubscriptions = async (limit = 20) => {
  const { data } = await api.get<AccountSubscriptionsResponse>('account/subscriptions', {
    params: { limit },
  });
  return data;
};

export const getAccountSavedPosts = async (limit = 20) => {
  const { data } = await api.get<AccountSavedPostsResponse>('account/saved-posts', {
    params: { limit },
  });
  return data;
};

export const updateAccountProfile = async (input: UpdateAccountProfileInput) => {
  const { data } = await api.patch<AccountProfileResponse>('account', input, {
    validationScope: 'accountProfile',
  });
  return data;
};

export const changePassword = async (input: ChangePasswordInput) => {
  const { data } = await api.post<ChangePasswordResponse>('account/password', input, {
    validationScope: 'changePassword',
  });
  return data;
};

export const verifyEmail = async (input: VerifyEmailInput) => {
  const { data } = await api.post<VerifyEmailResponse>('auth/verify-email', input);
  return data;
};

export const resendVerificationEmail = async (email: string) => {
  const { data } = await api.post<MessageResponse>(
    'auth/resend-verification',
    { email },
    { validationScope: 'resendVerification' },
  );
  return data;
};

export const requestPasswordReset = async (input: RequestPasswordResetInput) => {
  const { data } = await api.post<MessageResponse>('auth/forgot-password', input, {
    validationScope: 'forgotPassword',
  });
  return data;
};

export const resetPassword = async (input: ResetPasswordInput) => {
  const { data } = await api.post<ResetPasswordResponse>('auth/reset-password', input, {
    validationScope: 'resetPassword',
  });
  return data;
};

export const logoutUser = async () => {
  const { data } = await api.delete<{ data: { success: boolean } }>('auth/logout');
  return data;
};

export const uploadAvatar = async (file: File) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const { data } = await api.post<AvatarUploadResponse>('account/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return data;
};
