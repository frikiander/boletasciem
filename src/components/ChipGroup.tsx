interface ChipOption {
  value: string;
  label: string;
}

interface ChipGroupProps {
  title: string;
  subtitle?: string;
  options: Array<string | ChipOption>;
  selected: string[];
  onToggle: (value: string) => void;
  tone?: 'indigo' | 'emerald' | 'amber' | 'violet';
  maxHint?: string;
}

const TONE_CLASSES: Record<
  NonNullable<ChipGroupProps['tone']>,
  { active: string; inactive: string }
> = {
  indigo: {
    active: 'border-indigo-600 bg-indigo-600 text-white shadow-xs',
    inactive: 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60',
  },
  emerald: {
    active: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
    inactive: 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60',
  },
  amber: {
    active: 'border-amber-500 bg-amber-500 text-white shadow-xs',
    inactive: 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/60',
  },
  violet: {
    active: 'border-violet-600 bg-violet-600 text-white shadow-xs',
    inactive: 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/60',
  },
};

export function ChipGroup({
  title,
  subtitle,
  options,
  selected,
  onToggle,
  tone = 'indigo',
  maxHint,
}: ChipGroupProps) {
  const styles = TONE_CLASSES[tone];

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-slate-800">{title}</h4>
          {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
        </div>
        {maxHint && (
          <span className="shrink-0 text-[10px] font-medium text-slate-400">{maxHint}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const label = typeof opt === 'string' ? opt : opt.label;
          const isSelected = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              onClick={() => onToggle(value)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                isSelected ? styles.active : styles.inactive
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
