import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/popup/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/popup/components/ui/collapsible';
import { Field, FieldGroup, FieldLabel, FieldTitle } from '@/popup/components/ui/field';
import { Kbd } from '@/popup/components/ui/kbd';
import { Separator } from '@/popup/components/ui/separator';
import { Slider } from '@/popup/components/ui/slider';
import { Switch } from '@/popup/components/ui/switch';
import { DEFAULT_LOOK, type Look } from '../../shared/settings.ts';
import { openShortcutSettings } from '../chrome-api.ts';
import { t } from '../i18n.ts';

/** Sepia and grayscale come last: they have no effect on Paper, which hides them. */
const SLIDERS = [
  { id: 'brightness', min: 50, max: 150 },
  { id: 'contrast', min: 50, max: 150 },
  { id: 'sepia', min: 0, max: 100 },
  { id: 'grayscale', min: 0, max: 100 },
] as const;

interface AdjustmentsProps {
  look: Look;
  detectDarkPages: boolean;
  shortcut: string;
  onLookChange: (changes: Partial<Look>) => void;
  onDetectChange: (detectDarkPages: boolean) => void;
}

export function Adjustments({
  look,
  detectDarkPages,
  shortcut,
  onLookChange,
  onDetectChange,
}: AdjustmentsProps) {
  const [open, setOpen] = useState(false);
  const sliders = look.theme === 'paper' ? SLIDERS.slice(0, 2) : SLIDERS;
  const isAdjusted = sliders.some(({ id }) => look[id] !== DEFAULT_LOOK[id]);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="relative">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="group h-11 w-full justify-between rounded-none px-4 text-[13px] font-normal text-muted-foreground has-[>svg]:px-4 data-[state=open]:text-foreground"
        >
          {t('adjustments')}
          <ChevronDown
            className="transition-transform group-data-[state=open]:rotate-180"
            aria-hidden
          />
        </Button>
      </CollapsibleTrigger>
      {open && isAdjusted && (
        <Button
          variant="ghost"
          size="xs"
          className="absolute top-2.5 right-10 font-normal text-muted-foreground"
          onClick={() => {
            const { brightness, contrast, sepia, grayscale } = DEFAULT_LOOK;
            onLookChange({ brightness, contrast, sepia, grayscale });
          }}
        >
          {t('reset')}
        </Button>
      )}
      <CollapsibleContent>
        <FieldGroup className="gap-3.5 px-4 pt-1 pb-4">
          {sliders.map(({ id, min, max }) => (
            <Field key={id} orientation="horizontal">
              <FieldTitle className="w-20 flex-none!">{t(id)}</FieldTitle>
              <Slider
                aria-label={t(id)}
                min={min}
                max={max}
                step={5}
                value={[look[id]]}
                onValueChange={([value]) => {
                  if (value !== undefined) onLookChange({ [id]: value });
                }}
              />
              <span className="w-7 shrink-0 text-right text-muted-foreground tabular-nums">
                {look[id]}
              </span>
            </Field>
          ))}
          <Separator />

          <Field orientation="horizontal">
            <FieldLabel htmlFor="keep-dark" className="flex-1">
              {t('keepDark')}
            </FieldLabel>
            <Switch id="keep-dark" checked={detectDarkPages} onCheckedChange={onDetectChange} />
          </Field>
          <Field orientation="horizontal">
            <FieldTitle className="flex-1">{t('shortcut')}</FieldTitle>
            {shortcut ? (
              <Kbd>{shortcut}</Kbd>
            ) : (
              <Button variant="outline" size="xs" onClick={openShortcutSettings}>
                {t('setShortcut')}
              </Button>
            )}
          </Field>
        </FieldGroup>
      </CollapsibleContent>
    </Collapsible>
  );
}
