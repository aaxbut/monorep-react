import { observer } from 'mobx-react-lite';
import { X, CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react';
import { useUiStore } from '@stores/rootStore';
import { cn } from '@lib/cn';
import type { Notification } from '@repo/shared-types';

const ICONS: Record<Notification['type'], React.ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 text-green-600" />,
  error: <XCircle className="h-4 w-4 text-red-600" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-600" />,
  info: <Info className="h-4 w-4 text-blue-600" />,
};

const BG: Record<Notification['type'], string> = {
  success: 'bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800',
  error: 'bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800',
  warning: 'bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800',
  info: 'bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800',
};

export const Toaster = observer(() => {
  const ui = useUiStore();

  if (!ui.notifications.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {ui.notifications.map((n) => (
        <div
          key={n.id}
          className={cn(
            'flex items-start gap-3 rounded-lg border p-3 shadow-md animate-in slide-in-from-right-2 fade-in-0',
            BG[n.type],
          )}
        >
          <span className="mt-0.5 shrink-0">{ICONS[n.type]}</span>
          <p className="flex-1 text-sm text-foreground">{n.message}</p>
          <button
            onClick={() => ui.removeNotification(n.id)}
            className="shrink-0 rounded-sm opacity-70 hover:opacity-100 focus:outline-none"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
});
