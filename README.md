# YouTube to MP3 (Next.js)

One Next.js app for both the UI and the API. Use it only for content you own or have permission to download.

```
app/          page.jsx, layout.jsx, api/{audio-info,convert-mp3,health}/route.js
components/   UI parts
lib/client/   browser helpers
lib/server/   yt-dlp, processes, limits, temp files
lib/shared/   URL validation, errors, filenames
proxy.js      password and host checks
```

## Run on Windows

Install the tools once, then open a new PowerShell window:

```powershell
winget install OpenJS.NodeJS.LTS
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg
winget install DenoLand.Deno
```

In the project folder:

```powershell
npm install
npm run build
npm start
```

Open http://localhost:3000. For development use `npm run dev`. Check tools at `/api/health`.

## Private access from your phone

Install Tailscale on the PC and phone, then run `tailscale serve --bg 3000` on the PC.

## Free cloud deploy (Render)

Push to a private GitHub repository, create a **Web Service** with language **Docker** and the **Free** instance type, and set `APP_PASSWORD`. YouTube often blocks cloud IPs, so downloads may fail there.

Vercel and other serverless hosts are not supported: this app runs `yt-dlp` and `ffmpeg` as long-running processes.

## Security

Argument-array `spawn` with no shell, rebuilt YouTube URLs only, per-job temp folders with cleanup, rate and concurrency limits, same-origin POSTs, optional Basic auth (required in Docker).
