'use client';

import { useEffect, useRef, useState } from 'react';
import Alert from '@/components/Alert.jsx';
import BitrateSelector from '@/components/BitrateSelector.jsx';
import PreviewCard from '@/components/PreviewCard.jsx';
import ProgressBar from '@/components/ProgressBar.jsx';
import ThemeToggle from '@/components/ThemeToggle.jsx';
import UrlForm from '@/components/UrlForm.jsx';
import { downloadMp3, getAudioInfo } from '@/lib/client/api.js';
import { formatDuration, isYouTubeUrl } from '@/lib/client/youtube.js';

export default function App() {
  const [url, setUrl] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [info, setInfo] = useState(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [bitrate, setBitrate] = useState('192k');
  const [status, setStatus] = useState('idle'); // idle | fetching | downloading
  const [percent, setPercent] = useState(null);
  const [error, setError] = useState('');
  const [savedAs, setSavedAs] = useState('');
  const requestRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  function startRequest() {
    requestRef.current?.abort();
    requestRef.current = new AbortController();
    setError('');
    setSavedAs('');
    return requestRef.current;
  }

  function changeUrl(value) {
    // Editing the link discards the old preview so it can never mismatch.
    requestRef.current?.abort();
    setStatus('idle');
    setUrl(value);
    setInvalid(false);
    setInfo(null);
    setError('');
    setSavedAs('');
  }

  async function fetchInfo() {
    if (!isYouTubeUrl(url)) {
      setInvalid(true);
      return;
    }
    const controller = startRequest();
    const requested = url.trim();
    setInfo(null);
    setStatus('fetching');
    try {
      const data = await getAudioInfo(requested, controller.signal);
      if (controller.signal.aborted) return;
      setInfo(data);
      setSourceUrl(requested);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (requestRef.current === controller) setStatus('idle');
    }
  }

  async function download() {
    const controller = startRequest();
    setPercent(null);
    setStatus('downloading');
    try {
      const filename = await downloadMp3({
        url: sourceUrl,
        bitrate,
        signal: controller.signal,
        onProgress: setPercent,
      });
      setSavedAs(filename);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (requestRef.current === controller) setStatus('idle');
    }
  }

  function cancel() {
    requestRef.current?.abort();
    setStatus('idle');
  }

  const downloading = status === 'downloading';
  const blocked = info?.isLive
    ? 'Live and upcoming streams cannot be converted.'
    : info?.tooLong
      ? `This video is longer than the ${formatDuration(info.maxDuration)} limit.`
      : '';

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-8">
      <header className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">
          YouTube <span className="text-rose-500">→</span> MP3
        </h1>
        <ThemeToggle />
      </header>

      <main className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
          <UrlForm
            value={url}
            onChange={changeUrl}
            onSubmit={fetchInfo}
            loading={status === 'fetching'}
            disabled={downloading}
            invalid={invalid}
          />
          {status === 'fetching' && (
            <p role="status" className="mt-4 animate-pulse text-sm text-slate-500 dark:text-slate-400">
              Reading video details…
            </p>
          )}
        </section>

        {error && <Alert>{error}</Alert>}

        {info && (
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <PreviewCard info={info} />
            {blocked ? (
              <Alert>{blocked}</Alert>
            ) : (
              <>
                <BitrateSelector value={bitrate} onChange={setBitrate} disabled={downloading} />
                {downloading ? (
                  <div className="space-y-3">
                    <ProgressBar percent={percent} />
                    <button type="button" onClick={cancel} className="text-sm font-medium underline">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={download}
                    className="w-full rounded-lg bg-rose-600 px-5 py-3 font-semibold text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
                  >
                    Download MP3
                  </button>
                )}
              </>
            )}
            {savedAs && <Alert type="success">Saved {savedAs}. Check your Downloads folder.</Alert>}
          </section>
        )}
      </main>

      <footer className="mt-auto pt-10 text-center text-xs text-slate-500 dark:text-slate-400">
        For personal use with content you own or have permission to download.
      </footer>
    </div>
  );
}
