# Deployment & Environment Variable Checklist

This document lists recommended environment variables, deployment steps, and configuration notes for the Portfolio CMS backend.

## Recommended environment variables (.env)

- `NODE_ENV` - `production` or `development` (default: `development`)
- `PORT` - HTTP port (default: `5000`)
- `CORS_ORIGINS` - Comma-separated list of allowed frontend origins (e.g. `http://localhost:8080,https://example.com`)
- `STORAGE_TYPE` - `json` (default) or `cloud` (when using cloud storage service)
- `UPLOADS_DIR` - Absolute path to uploads directory (optional; defaults to `portfolio-cms/backend/uploads`)
- `DB_FILE` - Path to SQLite DB file (optional; defaults to `portfolio-cms/backend/data/chat.db`)
- `ESCALATION_PHONE` - Phone number for WhatsApp escalation (E.164 or local digits; default `+9779805808089`)
- `MAX_UPLOAD_TOTAL_BYTES` - Numeric bytes cap for total uploads (default `524288000` (500MB))
- `MAX_FILE_SIZE` - Max body size for express.json / urlencoded (default `50mb`)
- `RETENTION_DAYS` - Number of days to retain chat history and attachments (default `30`)
- `CLEANUP_CRON` - Cron schedule for cleanup (default `0 2 * * *` daily 02:00 UTC)
- `CRON_TIMEZONE` - Timezone for cron (default `UTC`)
- `RATE_LIMIT_WINDOW_MS` - Rate limiter window in ms (default 15min)
- `RATE_LIMIT_MAX_REQUESTS` - Max requests per window (default 100)
- `REQUEST_TIMEOUT_MS` - Request timeout in ms (default 30000)

## Secrets / API keys (store securely)

- `OPENAI_API_KEY` (or other LLM provider key) — keep server-side only
- `CLOUD_STORAGE_KEY` / `CLOUD_STORAGE_SECRET` — if using S3/Cloudinary

## Storage choices

- Development: use local filesystem (`uploads/`) and SQLite (`data/chat.db`). Simple and inexpensive.
- Production: prefer cloud storage for uploads (S3/Cloudinary) and a managed DB (Postgres). If using Postgres, replace SQLite helper with proper client and migrate schema.

## Quick start (local)

1. Install dependencies

```bash
cd portfolio-cms/backend
npm install
```

2. Create `.env` (see `.env.example`)

3. Start server

```bash
node server.js
```

4. Serve frontend (static server or host behind a domain)

```bash
npx http-server ../public_html -p 8080
```

## Production notes

- Run using a process manager (`pm2`, `systemd`) and set `NODE_ENV=production`.
- Use HTTPS termination at a reverse proxy (nginx) or managed hosting.
- Configure `CORS_ORIGINS` to your site URL; do not leave open in production.
- Secure environment variables using your host provider secrets manager.
- Consider replacing in-memory rate limiter with Redis-backed limiter for multiple instances.

## Cleanup & Retention

- `RETENTION_DAYS` controls how old data is before being deleted.
- `CLEANUP_CRON` controls schedule. Defaults to daily at 02:00 UTC.
- Monitor storage usage and tune `MAX_UPLOAD_TOTAL_BYTES`.

## Monitoring & Logs

- Logs printed to stdout; collect with your platform's log collector.
- Add health checks (`/api/health`) to your load balancer.

## Security checklist

- Enforce CORS to frontend origin only.
- Do not expose internal filesystem paths to clients.
- Sanitize filenames and validate MIME types server-side.
- Rate limit uploads and chat messages per IP/session.
- Use HTTPS and secure cookies if applicable.

---

If you'd like, I can also generate a sample `systemd` unit or `pm2` config and an `.env.example` file next.