# Fortress

A local-first password vault with encrypted sync through Supabase. The master password never leaves the device; Supabase stores a wrapped vault key and ciphertext, never a credential in plaintext.

This is a fresh project. The old PassW/Fortress app remains in its own repo for reference; no legacy migration code is imported here. Old data comes in through the portable encrypted backup format described below.

---

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 with KannaUI tokens and an Apple-leaning Fortress preset
- KannaUI source copied locally (shadcn-style), not a runtime dependency
- Supabase Auth + PostgreSQL + RLS
- Web Crypto API + Argon2id via `hash-wasm`
- Vitest for crypto, backup and generator tests

## Structure

```text
src/
├── app/                     # BrowserRouter, auth gate, vault gate
├── components/              # KannaUI primitives, app shell, auth shell
│   ├── blocks/backgrounds/  # KannaUI BackgroundPattern (topographic)
│   └── ui/                  # button, card, dialog, field, toast, …
├── features/
│   ├── auth/                # Supabase session, login, register
│   ├── vault/               # key setup, unlock, provider, repository
│   ├── credentials/         # encrypted credential CRUD
│   ├── generator/           # cryptographic password generator
│   ├── security-codes/      # encrypted recovery codes and attachments
│   ├── settings/            # master password, quick unlock PIN, auto-lock
│   └── backup/              # encrypted export/import
├── lib/
│   ├── crypto/              # encoding, AES-GCM, Argon2id, PIN, vault key
│   ├── supabase.ts
│   ├── theme.ts
│   └── utils.ts
├── styles/tokens.css        # KannaUI token contract
├── index.css                # Fortress preset over KannaUI tokens
└── main.tsx
scripts/export-legacy.ts     # one-off v1/v2 → .fortress-backup exporter
supabase/migrations/         # versioned v3 schema
```

## Crypto model

```text
master password
  └─ Argon2id(salt, 64 MiB, 3 iterations) → KEK
       └─ AES-GCM unwrap → vault key (32 random bytes)
            └─ AES-GCM seal/open → credentials and security codes
```

- KDF defaults: Argon2id, 64 MiB, 3 iterations, 1 lane, 32-byte output.
- Wrapped vault key: AES-GCM, AAD `fortress:v3:vault-key`.
- Vault check: a known plaintext encrypted with the vault key.
- Entry payload: JSON encrypted with AES-GCM, AAD `fortress:v3:credential:<id>` or `fortress:v3:security-code:<id>`.
- Backup: Argon2id from a separate export passphrase, then AES-GCM with AAD `fortress:v3:backup`.
- Recovery: SHA-256(recovery key) as an AES-GCM key wrapping the same vault key.
- PIN: Argon2id (32 MiB, 3 iterations) from a 6–10 digit PIN, then AES-GCM wrapping the vault key. The wrap stays in `localStorage` and is bound to the user id.
- Changing the master password re-wraps the vault key; entries are not re-encrypted.

## Supabase setup

1. Create a project and copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. These are public client values; never put a service-role key in the frontend.

2. Run the schema in the SQL editor, or with the Supabase CLI:
   ```bash
   supabase db push
   ```
   The file is [`supabase/migrations/202612090001_fortress_v3.sql`](supabase/migrations/202612090001_fortress_v3.sql). It creates `vaults_v3`, `credentials_v3`, `security_codes_v3`, RLS policies, indexes and updated-at triggers.

3. Deploy over HTTPS. Web Crypto requires a secure context; `localhost` is the exception.

## Email confirmation does not arrive

The project has `mailer_autoconfirm: false`, so Supabase requires email confirmation. Supabase's default mail service is intended for testing and is rate-limited; it can also land in spam.

Check, in order:

1. **Spam / promotions** for `noreply@mail.app.supabase.io`. Wait a minute; the default mailer queues.
2. **Supabase → Logs → Auth** for `email rate limit exceeded`, `Error sending confirmation email`, or SMTP errors.
3. **Supabase → Authentication → URL Configuration**: set the Site URL to `http://localhost:5173` and allow `http://localhost:5173/**` and your production URL. The app sends `emailRedirectTo = window.location.origin + "/login"`, so the current origin must be allowed.
4. **Supabase → Authentication → Emails → SMTP Settings**: configure a real SMTP provider (Resend, Brevo, SendGrid, Postmark) with a verified sender domain. This is the reliable fix for delivery.
5. For local development only, disable **Authentication → Providers → Email → Confirm email**. Existing unconfirmed users can be confirmed manually in **Authentication → Users**, or deleted and recreated.

The app now exposes **Resend confirmation email** on the register screen and when sign-in fails with an unconfirmed account.

### Confirm one local user without email

If you only need to get past confirmation while developing, use the server-only admin script:

```bash
# Add SUPABASE_SERVICE_ROLE_KEY to .env first (Settings → API in Supabase).
# Never put it in a VITE_* variable or in frontend code.
pnpm confirm:user you@example.com
```

The script confirms the existing auth user with the Admin API. It does not disable confirmation globally and it does not expose the service-role key to the browser.

### Send auth emails with Resend

Supabase Auth sends confirmation emails through its own SMTP settings, not through frontend code. Configure Resend in **Supabase → Authentication → Emails → SMTP Settings**:

- Host: `smtp.resend.com`
- Port: `465` (SSL) or `587` (STARTTLS)
- Username: `resend`
- Password: your Resend API key (`re_...`)
- Sender: a verified domain address, for example `noreply@yourdomain.com`
- Sender name: `Fortress`

Verify the sending domain in Resend first. Then use **Send test email** in Supabase. A custom SMTP removes the default mailer’s restrictive delivery limits.

For a global local bypass, disable **Authentication → Providers → Email → Confirm email**. That is a dashboard switch, not something the app should fake.

## Reset app data (destructive)

Do this only after you have a verified `.fortress-backup`. In the SQL editor, drop the Fortress tables and re-run the migration:

```sql
drop table if exists
  public.security_codes_v3,
  public.credentials_v3,
  public.vaults_v3
cascade;
```

It does **not** touch `auth.users`, so the Supabase account/login remains. After that, sign in again, create the vault and import the backup from **Backups**.

## Commands

```bash
pnpm install
pnpm dev           # Vite
pnpm build         # tsc --noEmit && vite build
pnpm typecheck     # tsc --noEmit
pnpm test          # Vitest crypto, backup and generator tests
pnpm preview
pnpm export:legacy # one-off legacy export; requires .env values
```

`pnpm lint` currently aliases `tsc --noEmit`; the KannaUI source is TypeScript and is checked by the compiler.

## Deploy

Any static host works: build with `pnpm build` and publish `dist`. The app uses the History API, so the host must rewrite unknown paths to `index.html`. Netlify reads `public/_redirects` (`/* /index.html 200`), which Vite copies into `dist`; on other hosts configure the equivalent SPA fallback. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the build environment.

## Install as an app

Fortress ships a web manifest (`public/manifest.webmanifest`), maskable icons and a minimal service worker, so Chrome on Android offers **Install app** (also available in Settings → App → Install). The installed app opens in standalone mode at `/app`.

The service worker does not cache vault data or API responses; it only satisfies the installability requirement, so every launch uses the network. Set `scope` and `start_url` in the manifest if you deploy under a subpath.

## First run

1. Create a Supabase account or sign in.
2. Create the vault master password. It must be at least 12 characters.
3. Save the recovery key shown once. Fortress cannot recover it.
4. Add credentials. They are encrypted before insert.
5. Use **Backups** to export an encrypted copy before relying on the vault.

## Backups

**Export** in-app:

- Backups → choose an export passphrase (minimum 12 characters) → download `.fortress-backup`.
- The file contains decrypted entries encrypted with that passphrase, not your master password.
- Keep the passphrase separate from the file.

**Import** in-app:

- Backups → choose the `.fortress-backup` file → enter the export passphrase → preview counts → import.
- Entries with the same ID are updated; new entries are added.
- The import runs after the new vault is unlocked and re-encrypts everything with the new vault key.

## Moving from the old app

The old data is not imported as code. Use the standalone exporter in `scripts/export-legacy.ts`:

```bash
cp .env.example .env
# fill VITE_SUPABASE_*, FORTRESS_EMAIL, FORTRESS_PASSWORD,
# LEGACY_VERSION (v1 or v2), LEGACY_MASTER_PASSWORD,
# EXPORT_PASSPHRASE

pnpm export:legacy
```

It signs in to Supabase, reads the old vault, decrypts locally, and writes `fortress-backup.json`. Run `pnpm verify:legacy` first if you want a read-only password check. Then import that file from **Backups** in the new app.

- `LEGACY_VERSION=v1`: tries PBKDF2 with 100,000 and 600,000 iterations, because older vaults may use either. `LEGACY_USE_STORED_CODE` is a flag: set it to `1` to read the old `vault_code` from Supabase; never paste a password into that variable. If the old vault has no stored code, you need the v1 master password.
- `LEGACY_VERSION=v2`: Argon2id key from the v2 master password.
- The exporter never writes the export passphrase into the file.
- After importing and verifying, remove the old project's data and rotate the Supabase account password. The new project does not need the old tables.

## Quick unlock PIN

The PIN is optional and device-bound. Fortress derives an AES-GCM key from a 6–10 digit PIN with Argon2id and uses it to wrap the vault key; the wrap lives only in this browser under `fortress_pin_wrap_v3`, together with the chosen length. The master password always remains a fallback, and the recovery key works as before.

After five wrong attempts the keypad locks with an exponential cooldown (30 s up to 15 min). This is a convenience unlock, not a replacement for the master password: a short PIN has low entropy, so the real protection is the device lock and disk encryption.

To enable it: unlock the vault, open **Settings → Unlock methods → Quick unlock PIN → Set up**. To remove it, use **Remove** in the same row; that clears the local wrap.

## Security codes

Codes are stored one per line; commas also split them on save. Each row has its own copy button: copying writes a single code to the clipboard and removes it from the entry. If it was the last code and the entry has no attachment, the entry is deleted.

## Security boundaries

- **Never:** store the master password, an unwrapped vault key, a recovery key, or an export passphrase in Supabase/localStorage/sessionStorage.
- **Never:** send the master password to an API.
- **Never:** trust the client as the only authorization layer; every v3 table has RLS by `auth.uid() = user_id`.
- **Always:** use the vault key for entry encryption and AAD tied to the record.
- **Always:** run `pnpm test` and `pnpm build` before shipping changes.
- **Ask first:** schema changes, KDF parameter changes, backup format changes, and anything that touches recovery.

## Known limitations

- The Supabase session is persisted by the Supabase client. On a shared machine, sign out or use a browser profile you control.
- The quick unlock PIN is local to the browser profile where it was created; it is not synced across devices. Its low entropy means the device lock is the real barrier.- No server-side session revocation beyond Supabase's own auth.
- The recovery key is shown once; there is no recovery email.
- Attachments in security codes are stored as encrypted base64 and limited to 2 MB.
- Legacy export depends on the old Supabase tables still existing until the backup is verified.

## Design

The shell keeps the Fortress Apple-like language: system display faces, tight tracking, neutral surfaces, a single blue action color and KannaUI's topographic background on auth screens. Tokens live in `src/index.css` and `src/styles/tokens.css`; the component source is under `src/components/ui/`.
