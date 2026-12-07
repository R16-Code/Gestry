interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  tone?: 'accent' | 'good' | 'warn';
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  tone = 'accent',
}: ToggleSwitchProps) {
  const activeTrackClass =
    tone === 'good'
      ? 'bg-[#39FF88] border-[#39FF88]'
      : tone === 'warn'
        ? 'bg-[#FFB800] border-[#FFB800]'
        : 'bg-[var(--accent)] border-[var(--accent)]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
      } ${checked ? activeTrackClass : 'bg-[#262622] border-[#3A3A34] hover:border-[#4F4E46]'}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150 ${
          checked
            ? 'translate-x-[18px] bg-[#0B0B0A]'
            : 'translate-x-[2px] bg-[#B5B0A4]'
        }`}
      />
    </button>
  );
}
