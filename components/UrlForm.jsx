export default function UrlForm({ value, onChange, onSubmit, loading, disabled, invalid }) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label htmlFor="url" className="mb-2 block text-sm font-medium">
        YouTube video link
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="url"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck="false"
          placeholder="https://www.youtube.com/watch?v=…"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'url-error' : undefined}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30 disabled:opacity-60 aria-invalid:border-red-500 dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="submit"
          disabled={loading || disabled || !value.trim()}
          className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          {loading ? 'Fetching…' : 'Fetch Info'}
        </button>
      </div>
      {invalid && (
        <p id="url-error" className="mt-2 text-sm text-red-600 dark:text-red-400">
          Enter a full youtube.com or youtu.be video link.
        </p>
      )}
    </form>
  );
}
