import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { logoutUser } from '../api/auth.api';
import { queryClient } from '../lib/queryClient';
import { authStore } from '../store/authStore';
import { notificationStore } from '../store/notificationStore';
import { wsStore } from '../store/wsStore';

export const useLogout = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logoutUser,
    onSettled: async () => {
      wsStore.getState().disconnect();
      authStore.getState().clearAuth();
      notificationStore.getState().resetUnreadCount();
      await queryClient.invalidateQueries();
      navigate('/login', { replace: true });
    },
  });
};
