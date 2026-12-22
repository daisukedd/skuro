import { RadioGroup } from 'radix-ui';
import { PRESET_IDS, PRESETS, type PresetId } from '../../shared/presets.ts';
import { t } from '../i18n.ts';

interface PresetPickerProps {
  value: PresetId;
  disabled: boolean;
  onChange: (preset: PresetId) => void;
}

export function PresetPicker({ value, disabled, onChange }: PresetPickerProps) {
  return (
    <RadioGroup.Root
      aria-label={t('themes')}
      className="grid grid-cols-4 gap-x-2 gap-y-2.5"
      value={value}
      disabled={disabled}
      onValueChange={(preset) => {
        onChange(preset as PresetId);
      }}
    >
      {PRESET_IDS.map((id) => {
        const { background, text } = PRESETS[id];
        return (
          <RadioGroup.Item
            key={id}
            value={id}
            className="group flex flex-col items-center gap-1.5 text-xs text-muted-foreground outline-none data-[state=checked]:text-foreground"
          >
            <span
              className="flex h-11 w-full flex-col justify-center gap-1.5 rounded-lg px-2.5 ring-1 ring-border transition-shadow group-hover:ring-muted-foreground group-focus-visible:ring-3 group-focus-visible:ring-ring group-data-[state=checked]:ring-2 group-data-[state=checked]:ring-primary"
              style={{ background, color: text }}
              aria-hidden
            >
              <span className="h-1 w-3/5 rounded-full bg-current" />
              <span className="h-1 w-full rounded-full bg-current opacity-45" />
              <span className="h-1 w-4/5 rounded-full bg-current opacity-45" />
            </span>
            {t(`preset_${id}`)}
          </RadioGroup.Item>
        );
      })}
    </RadioGroup.Root>
  );
}
