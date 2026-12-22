import { Power } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/popup/components/ui/button';
import { Switch } from '@/popup/components/ui/switch';
import {
  changeLook,
  getLook,
  setSiteActive,
  setSitePreset,
  type Look,
  type Settings,
} from '../shared/settings.ts';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/popup/components/ui/field';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@/popup/components/ui/item';
import { Separator } from '@/popup/components/ui/separator';
import { Adjustments } from './components/adjustments.tsx';
import { LookPanel } from './components/look-panel.tsx';
import { useSettings } from './hooks/use-settings.ts';
import { useStatus } from './hooks/use-status.ts';
import { t } from './i18n.ts';
import { getSiteState } from './site-status.ts';

function getHostname(url: string | undefined): string {
  const { protocol, hostname } = new URL(url ?? 'about:blank');
  return /^https?:$/.test(protocol) ? hostname.replace(/^www\./, '') : '';
}

interface AppProps {
  initialSettings: Settings;
  tab: chrome.tabs.Tab | undefined;
  shortcut: string;
}

export function App({ initialSettings, tab, shortcut }: AppProps) {
  const [settings, update] = useSettings(initialSettings);
  const status = useStatus(tab);
  const { enabled } = settings;
  const { active, message } = getSiteState(settings, status);
  const name = getHostname(tab?.url) || t('thisPage');
  const site = status?.site ?? '';
  const look = getLook(settings, site);
  const hasPreset = Boolean(settings.sites[site]?.look);

  const onLookChange = (changes: Partial<Look>) => {
    const next = changeLook(settings, site, changes);
    // Picking a theme on a site that was left untouched is a request to apply it there.
    const isKeptDark = message === 'siteAlreadyDark';
    update(isKeptDark ? setSiteActive(next, site, true, true) : next);
  };

  return (
    <main className="grid grid-cols-[minmax(0,1fr)]">
      <header className="flex h-12 items-center justify-between pr-2 pl-4">
        <h1 className="text-sm font-semibold tracking-tight">Skuro</h1>
        <Button
          variant="ghost"
          size="icon-sm"
          className={cn(!enabled && 'text-muted-foreground')}
          aria-label={t('everywhere')}
          aria-pressed={enabled}
          title={t('everywhere')}
          onClick={() => {
            update({ ...settings, enabled: !enabled });
          }}
        >
          <Power aria-hidden />
        </Button>
      </header>
      <Separator />

      <Item className="flex-nowrap py-3">
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle className="block w-full truncate" title={name}>
            {name}
          </ItemTitle>
          <ItemDescription className="flex items-center gap-1.5 text-xs" role="status">
            <span
              className={cn('size-1.5 rounded-full bg-input', active && 'bg-success')}
              aria-hidden
            />
            {message ? t(message) : '\u00a0'}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Switch
            aria-label={t('siteToggle', name)}
            checked={active}
            disabled={!enabled || !status}
            onCheckedChange={(next) => {
              if (status) update(setSiteActive(settings, site, next, status.pageIsDark));
            }}
          />
        </ItemActions>
      </Item>

      {enabled && (
        <>
          <Separator />
          <section className="p-4">
            <LookPanel look={look} seed={status && status.seed} onChange={onLookChange} />
          </section>
          <Separator />
          <Field orientation="horizontal" className="px-4 py-3" data-disabled={!status}>
            <FieldContent className="gap-0.5">
              <FieldLabel htmlFor="site-preset">{t('sitePreset')}</FieldLabel>
              <FieldDescription className="text-xs">
                {t(hasPreset ? 'sitePresetOn' : 'sitePresetOff')}
              </FieldDescription>
            </FieldContent>
            <Switch
              id="site-preset"
              checked={hasPreset}
              disabled={!status}
              onCheckedChange={(saved) => {
                update(setSitePreset(settings, site, saved));
              }}
            />
          </Field>
          <Separator />
          <Adjustments
            look={look}
            detectDarkPages={settings.detectDarkPages}
            shortcut={shortcut}
            onLookChange={onLookChange}
            onDetectChange={(detectDarkPages) => {
              update({ ...settings, detectDarkPages });
            }}
          />
        </>
      )}
    </main>
  );
}
