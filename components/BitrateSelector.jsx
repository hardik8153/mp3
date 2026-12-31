const OPTIONS = [
  { value: '128k', hint: 'Smaller file' },
  { value: '192k', hint: 'Balanced' },
  { value: '320k', hint: 'Largest file' },
];

export default function BitrateSelector({ value, onChange, disabled }) {
  return (
    <fieldset disabled={disabled} className="disabled:opacity-60">
      <legend className="mb-2 text-sm font-medium">Bitrate</legend>
      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className="cursor-pointer rounded-lg border border-slate-300 p-3 text-center has-checked:border-rose-500 has-checked:bg-rose-50 has-focus-visible:outline-2 has-focus-visible:outline-rose-500 dark:border-slate-700 dark:has-checked:bg-rose-950/40"
          >
            <input
              type="radio"
              name="bitrate"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="block font-semibold">{option.value}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{option.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
