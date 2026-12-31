import { useEffect, useState } from 'react';

/** percent === null means the server is still converting (no measurable progress). */
export default function ProgressBar({ percent }) {
  const [seconds, setSeconds] = useState(0);
  const converting = percent === null;

  useEffect(() => {
    const timer = setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span role="status">{converting ? 'Converting on the server…' : 'Downloading file…'}</span>
        <span className="tabular-nums">{converting ? `${seconds}s` : `${percent}%`}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Download progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={converting ? undefined : percent}
        className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
      >
        <div
          className={`h-full rounded-full bg-rose-500 ${converting ? 'w-1/3 animate-[slide_1.4s_ease-in-out_infinite]' : 'transition-[width]'}`}
          style={converting ? undefined : { width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
