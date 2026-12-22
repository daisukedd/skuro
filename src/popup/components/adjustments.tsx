import { Coffee, Contrast, Palette, Sun, type LucideIcon } from 'lucide-react';
import { Slider } from '@/popup/components/ui/slider';
import type { Settings } from '../../shared/settings.ts';
import { t } from '../i18n.ts';

export type Adjustment = 'brightness' | 'contrast' | 'sepia' | 'grayscale';

const SLIDERS: { id: Adjustment; icon: LucideIcon; min: number; max: number }[] = [
  { id: 'brightness', icon: Sun, min: 50, max: 150 },
  { id: 'contrast', icon: Contrast, min: 50, max: 150 },
  { id: 'sepia', icon: Coffee, min: 0, max: 100 },
  { id: 'grayscale', icon: Palette, min: 0, max: 100 },
];

interface AdjustmentsProps {
  settings: Settings;
  disabled: boolean;
  onChange: (id: Adjustment, value: number) => void;
}

export function Adjustments({ settings, disabled, onChange }: AdjustmentsProps) {
  return (
    <div className="grid gap-3.5">
      {SLIDERS.map(({ id, icon: Icon, min, max }) => (
        <div key={id} className="flex items-center gap-2.5 text-xs">
          <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="w-16 shrink-0">{t(id)}</span>
          <Slider
            aria-label={t(id)}
            min={min}
            max={max}
            step={5}
            value={[settings[id]]}
            disabled={disabled}
            onValueChange={([value]) => {
              if (value !== undefined) onChange(id, value);
            }}
          />
          <span className="w-9 shrink-0 text-right text-muted-foreground tabular-nums">
            {settings[id]}%
          </span>
        </div>
      ))}
    </div>
  );
}
