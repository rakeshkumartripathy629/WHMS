import { Boxes, Inbox } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  title = 'No data found',
  description = 'Try adjusting your filters or search query.',
  action
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
      <div className="rounded-full bg-muted p-3">
        {action ? <Boxes className="h-6 w-6 text-muted-foreground" /> : <Inbox className="h-6 w-6 text-muted-foreground" />}
      </div>
      <h3 className="mt-2 text-sm font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
