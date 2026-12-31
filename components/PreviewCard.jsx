import { formatDuration } from '../lib/client/youtube.js';

export default function PreviewCard({ info }) {
  return (
    <article className="flex flex-col gap-4 sm:flex-row">
      {info.thumbnail && (
        <img
          src={info.thumbnail}
          alt=""
          referrerPolicy="no-referrer"
          className="aspect-video w-full rounded-lg object-cover sm:w-56"
        />
      )}
      <div className="min-w-0">
        <h2 className="text-lg font-semibold wrap-break-word">{info.title}</h2>
        {info.uploader && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{info.uploader}</p>}
        <p className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-1 text-sm tabular-nums dark:bg-slate-800">
          {info.isLive ? 'Live or upcoming' : formatDuration(info.duration)}
        </p>
      </div>
    </article>
  );
}
