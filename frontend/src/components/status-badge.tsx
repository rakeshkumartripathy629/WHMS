import { Badge, type BadgeProps } from '@/components/ui/badge';

const SUCCESS = new Set(['COMPLETED', 'DELIVERED', 'APPROVED', 'AVAILABLE', 'ACTIVE', 'VERIFIED', 'PAID', 'RESOLVED']);
const WARNING = new Set(['PENDING', 'IN_TRANSIT', 'PARTIALLY_PAID', 'EXPIRING', 'LOW_STOCK', 'SHIPPED', 'PROCESSING']);
const DANGER = new Set(['CANCELLED', 'REJECTED', 'FAILED', 'INACTIVE', 'LOW', 'OUT_OF_STOCK', 'OVERDUE', 'REVOKED']);

export function statusVariant(status?: string): BadgeProps['variant'] {
  const s = (status ?? '').toUpperCase();
  if (SUCCESS.has(s)) return 'success';
  if (WARNING.has(s)) return 'warning';
  if (DANGER.has(s)) return 'destructive';
  return 'secondary';
}

export function StatusBadge({ status }: { status?: string }) {
  if (!status) return <Badge variant="outline">-</Badge>;
  return (
    <Badge variant={statusVariant(status)}>
      {status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
    </Badge>
  );
}
