import { Globe } from 'lucide-react';
import { cn } from 'cn';
import { Switch } from '@/popup/components/ui/switch';
import { t } from '../i18n.ts';
import type { SiteState } from '../site-status.ts';

interface SiteCardProps {
  site: string | undefined;
  state: SiteState;
  active: boolean;
  disabled: boolean;
  onToggle: (darken: boolean) => void;
}

export function SiteCard({ site, state, active, disabled, onToggle }: SiteCardProps) {
  const name = site || t('thisPage');
  return (
    <section className="flex items-center gap-3 rounded-xl border bg-card p-3">
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors',
          active && 'bg-primary/15 text-primary',
        )}
      >
        <Globe className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={name}>
          {name}
        </p>
        <p className="text-xs text-muted-foreground" role="status">
          {t(state.message)}
        </p>
      </div>
      <Switch
        aria-label={t('siteToggle', name)}
        checked={state.darken}
        disabled={disabled}
        onCheckedChange={onToggle}
      />
    </section>
  );
}
