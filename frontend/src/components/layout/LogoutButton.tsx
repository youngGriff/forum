import { ReactNode, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../ui/alert-dialog';
import { Button } from '../ui/button';
import { useLogout } from '../../hooks/useLogout';

export const LogoutButton = ({
  className,
  variant = 'secondary',
  children,
}: {
  className?: string;
  variant?: any;
  children?: ReactNode;
}) => {
  const logoutMutation = useLogout();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} className={className} disabled={logoutMutation.isPending}>
          {children ? children : (logoutMutation.isPending ? 'Signing out...' : 'Sign out')}
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of your account?</AlertDialogTitle>
          <AlertDialogDescription>
            We will clear your current session and send you back to the login page.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="secondary" disabled={logoutMutation.isPending}>
              Stay here
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              disabled={logoutMutation.isPending}
              onClick={() =>
                logoutMutation.mutate(undefined, {
                  onSettled: () => setIsOpen(false),
                })
              }
            >
              {logoutMutation.isPending ? 'Signing out...' : 'Yes, sign out'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
