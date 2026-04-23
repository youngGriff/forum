import { ReactNode } from 'react';
import { type ButtonProps, Button } from './button';
import { cn } from '@/lib/utils';

type PaginationControlsProps = {
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (page: number) => void;
  className?: string;
  infoClassName?: string;
  buttonGroupClassName?: string;
  buttonVariant?: ButtonProps['variant'];
  buttonSize?: ButtonProps['size'];
  previousLabel?: string;
  nextLabel?: string;
  renderSummary?: (input: { page: number; totalPages: number; totalItems?: number }) => ReactNode;
};

export const PaginationControls = ({
  page,
  totalPages,
  totalItems,
  onPageChange,
  className,
  infoClassName,
  buttonGroupClassName,
  buttonVariant = 'secondary',
  buttonSize = 'default',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  renderSummary,
}: PaginationControlsProps) => {
  const summary =
    renderSummary?.({ page, totalPages, totalItems }) ??
    `Page ${page} of ${totalPages}${typeof totalItems === 'number' ? ` · ${totalItems} total` : ''}`;

  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <p className={cn('text-sm text-white/55', infoClassName)}>{summary}</p>
      <div className={cn('flex gap-2', buttonGroupClassName)}>
        <Button
          type="button"
          variant={buttonVariant}
          size={buttonSize}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {previousLabel}
        </Button>
        <Button
          type="button"
          variant={buttonVariant}
          size={buttonSize}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          {nextLabel}
        </Button>
      </div>
    </div>
  );
};
