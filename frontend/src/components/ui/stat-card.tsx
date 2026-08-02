import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  accent?: 'default' | 'danger' | 'success' | 'warning';
  loading?: boolean;
}

const accentClasses: Record<NonNullable<StatCardProps['accent']>, string> = {
  default: 'text-primary',
  danger: 'text-destructive',
  success: 'text-emerald-600',
  warning: 'text-amber-600'
};

export function StatCard({ title, value, icon: Icon, hint, accent = 'default', loading }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {loading ? (
              <div className="h-8 w-16 animate-pulse rounded bg-muted" />
            ) : (
              <p className="text-2xl font-semibold tracking-tight">{value}</p>
            )}
          </div>
          <div className={cn('rounded-lg bg-muted/70 p-2', accentClasses[accent])}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}
