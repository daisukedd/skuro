import type { ReactNode } from 'react';
import { Field, FieldContent, FieldDescription, FieldTitle } from '@/popup/components/ui/field';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/popup/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/popup/components/ui/toggle-group';
import type { Seed } from '../../shared/aura.ts';
import { oklchToHex } from '../../shared/oklch.ts';
import type { Look } from '../../shared/settings.ts';
import {
  THEME_MODES,
  TONE_IDS,
  TONES,
  type PaperTone,
  type ThemeMode,
  type ToneId,
} from '../../shared/themes.ts';
import { t } from '../i18n.ts';

const MODE_LABELS = { aura: 'modeAura', paper: 'modePaper', tone: 'modeTone' } as const;

interface PanelProps {
  title: string;
  description: string;
  children: ReactNode;
}

function Panel({ title, description, children }: PanelProps) {
  return (
    <Field orientation="horizontal" className="h-11">
      <FieldContent className="gap-0.5">
        <FieldTitle>{title}</FieldTitle>
        <FieldDescription className="text-xs">{description}</FieldDescription>
      </FieldContent>
      {children}
    </Field>
  );
}

/** Cor detectada; `undefined` enquanto a página não responde. */
function SeedValue({ seed }: { seed: Seed | null | undefined }) {
  if (seed === undefined) return null;
  if (!seed) return <span className="text-muted-foreground">{t('auraNeutral')}</span>;
  const hex = oklchToHex(seed);
  return (
    <span className="flex items-center gap-2 uppercase tabular-nums">
      <span className="size-3 rounded-xs" style={{ background: hex }} aria-hidden />
      {hex}
    </span>
  );
}

interface LookPanelProps {
  look: Look;
  seed: Seed | null | undefined;
  onChange: (changes: Partial<Look>) => void;
}

export function LookPanel({ look, seed, onChange }: LookPanelProps) {
  return (
    <Tabs
      value={look.theme}
      onValueChange={(theme) => {
        onChange({ theme: theme as ThemeMode });
      }}
      className="gap-4"
    >
      <TabsList className="w-full" aria-label={t('modes')}>
        {THEME_MODES.map((mode) => (
          <TabsTrigger key={mode} value={mode} className="text-[13px]">
            {t(MODE_LABELS[mode])}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="aura">
        <Panel title={t('auraHint')} description={t('auraDescription')}>
          <SeedValue seed={seed} />
        </Panel>
      </TabsContent>

      <TabsContent value="paper">
        <Panel title={t('paperTitle')} description={t('paperDescription')}>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label={t('paperTone')}
            value={look.paperTone}
            onValueChange={(paperTone) => {
              // Clicar no item já escolhido o desmarcaria.
              if (paperTone) onChange({ paperTone: paperTone as PaperTone });
            }}
          >
            <ToggleGroupItem value="dark" className="text-xs">
              {t('paperDark')}
            </ToggleGroupItem>
            <ToggleGroupItem value="light" className="text-xs">
              {t('paperLight')}
            </ToggleGroupItem>
          </ToggleGroup>
        </Panel>
      </TabsContent>

      <TabsContent value="tone">
        <Field className="h-11 justify-between gap-0">
          <FieldTitle>{t(`tone_${look.tone}`)}</FieldTitle>
          <ToggleGroup
            type="single"
            spacing={1}
            aria-label={t('modeTone')}
            className="w-full justify-between"
            value={look.tone}
            onValueChange={(tone) => {
              if (tone) onChange({ tone: tone as ToneId });
            }}
          >
            {TONE_IDS.map((id) => (
              <ToggleGroupItem
                key={id}
                value={id}
                aria-label={t(`tone_${id}`)}
                title={t(`tone_${id}`)}
                className="size-6 min-w-0 rounded-full border border-input p-0 ring-offset-2 ring-offset-background data-[state=on]:ring-2 data-[state=on]:ring-foreground"
                style={{ background: TONES[id].background }}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ background: TONES[id].accent }}
                  aria-hidden
                />
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
      </TabsContent>
    </Tabs>
  );
}
