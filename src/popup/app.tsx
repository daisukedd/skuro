import type { ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/popup/components/ui/button';
import { Label } from '@/popup/components/ui/label';
import { Switch } from '@/popup/components/ui/switch';
import icon from '../../assets/icon.svg';
import type { StatusResponse } from '../shared/messages.ts';
import { DEFAULT_SETTINGS, setSite, type Settings } from '../shared/settings.ts';
import { Adjustments } from './components/adjustments.tsx';
import { PresetPicker } from './components/preset-picker.tsx';
import { SiteCard } from './components/site-card.tsx';
import { openShortcutSettings } from './chrome-api.ts';
import { useSettings } from './hooks/use-settings.ts';
import { t } from './i18n.ts';
import { getSiteState } from './site-status.ts';

const { brightness, contrast, sepia, grayscale } = DEFAULT_SETTINGS;
const DEFAULT_ADJUSTMENTS = { brightness, contrast, sepia, grayscale };

interface SectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

function Section({ title, action, children }: SectionProps) {
  return (
    <section className="grid gap-2.5">
      <div className="flex h-6 items-center justify-between">
        <h2 className="text-xs font-medium text-muted-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

interface AppProps {
  initialSettings: Settings;
  status: StatusResponse | null;
  shortcut: string;
  version: string;
}

export function App({ initialSettings, status, shortcut, version }: AppProps) {
  const [settings, update] = useSettings(initialSettings);
  const { enabled } = settings;
  const siteState = getSiteState(settings, status);
  const isAdjusted = Object.entries(DEFAULT_ADJUSTMENTS).some(
    ([id, value]) => settings[id as keyof typeof DEFAULT_ADJUSTMENTS] !== value,
  );

  return (
    <main className="grid gap-4 p-4">
      <header className="flex items-center gap-2.5">
        <img src={icon} alt="" className="size-7" />
        <h1 className="flex-1 text-base font-semibold">Skuro</h1>
        <Switch
          aria-label={t('darkMode')}
          checked={enabled}
          onCheckedChange={(checked) => {
            update({ ...settings, enabled: checked });
          }}
        />
      </header>

      <SiteCard
        site={status?.site}
        state={siteState}
        active={enabled && siteState.darken}
        disabled={!enabled || !status}
        onToggle={(darken) => {
          if (status) update(setSite(settings, status.site, darken, status.pageIsDark));
        }}
      />

      <div className={cn('grid gap-4 transition-opacity', !enabled && 'opacity-40')}>
        <Section title={t('themes')}>
          <PresetPicker
            value={settings.preset}
            disabled={!enabled}
            onChange={(preset) => {
              update({ ...settings, preset });
            }}
          />
        </Section>

        <Section
          title={t('adjustments')}
          action={
            <Button
              variant="ghost"
              size="xs"
              className={cn('-mr-1.5 text-muted-foreground', !isAdjusted && 'invisible')}
              disabled={!enabled}
              onClick={() => {
                update({ ...settings, ...DEFAULT_ADJUSTMENTS });
              }}
            >
              <RotateCcw aria-hidden />
              {t('reset')}
            </Button>
          }
        >
          <Adjustments
            settings={settings}
            disabled={!enabled}
            onChange={(id, value) => {
              update({ ...settings, [id]: value });
            }}
          />
        </Section>

        <div className="flex items-center justify-between gap-3 border-t pt-3.5">
          <Label htmlFor="keep-dark" className="text-xs leading-snug font-normal">
            {t('keepDark')}
          </Label>
          <Switch
            id="keep-dark"
            size="sm"
            checked={settings.detectDarkPages}
            disabled={!enabled}
            onCheckedChange={(detectDarkPages) => {
              update({ ...settings, detectDarkPages });
            }}
          />
        </div>
      </div>

      <footer className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {shortcut ? (
            <>
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans">{shortcut}</kbd>{' '}
              {t('shortcutHint')}
            </>
          ) : (
            <Button
              variant="link"
              size="xs"
              className="h-auto p-0 font-normal text-muted-foreground"
              onClick={openShortcutSettings}
            >
              {t('setShortcut')}
            </Button>
          )}
        </span>
        <span>v{version}</span>
      </footer>
    </main>
  );
}
