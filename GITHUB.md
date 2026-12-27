# Publish your study room

GitHub Pages serves the HTML, CSS and browser JavaScript. A separate Node process keeps participants, votes and chat in sync. Only the Node server needs credentials. All friends can use the same Pages link.

## 1. Prepare storage

Create a public repository for the app with a main branch. Use a separate public data repository for the books and results so the server cannot edit your app. Initialize the data repository with a README. Make sure its default branch accepts direct commits.

Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) restricted to the **data repository only**, with **Contents** set to **Read and write**. Use an expiration date and rotate it before it expires. Keep the token out of the frontend, Git, screenshots and chat.

## 2. Host the API

Push the app to the app repository. Create one persistent Node 22 web service from it on a host with HTTPS. Use `node server.mjs` as the start command. The service uses the host's PORT. Allow request bodies up to 15 MiB. Use one instance because active sessions live in memory.

Configure these environment variables on the service.

| Variable | Example or purpose |
| --- | --- |
| NODE_ENV | production |
| ALLOWED_ORIGINS | https://YOUR-ACCOUNT.github.io (origin only, no slash or project path) |
| STUDY_REPO | YOUR-ACCOUNT/study-data |
| STUDY_TOKEN | Secret fine-grained token |
| UPLOAD_KEY | A separate long random password. Share only with trusted PDF uploaders. |
| STUDY_SYNC_ROOMS | Set to `true` to publish aggregate results. Omit to keep results off GitHub. |

The upload password is separate from your GitHub token. A browser origin allowlist does not authenticate users. Apply rate limits at your hosting provider and use access controls for a friends-only API. If you enable result publishing, anyone able to create a room can publish their question text. Public data can be copied indefinitely. Upload only documents you may redistribute.

## 3. Enable Pages

1. In the app repository go to **Settings → Pages → Build and deployment** and choose **GitHub Actions**.
2. In **Settings → Secrets and variables → Actions → Variables**, add a repository variable named `API_URL` containing the HTTPS origin of the Node service, such as `https://study.example.org`. This value is public.
3. In **Actions → Publish Study to GitHub Pages**, run the workflow on main. Run again if you change the variable. Changes under `public/` on main also trigger a deployment.
4. Open the URL shown by the deployment, share a room link with a second browser, and vote from both. Upload a small PDF to verify it appears under `pdfs/` in the data repository.

## Persistence and retention

- With GitHub configured, PDFs up to 10 MiB are saved via the [GitHub Contents API](https://docs.github.com/en/rest/repos/contents). The library lists up to 1,000 files. A GitHub error fails the upload visibly.
- Optional public snapshots in `rooms/` contain the last revealed question, answer, explanation, participant count and aggregate votes. Changes within about a minute are combined. Snapshots are best effort. Restarts discard pending writes and active rooms. Check server logs for sync errors. Old commits remain in Git history.
- Chat stays in memory and expires after one hour or sooner if the process ends. Committing chat would leave copies in [Git history and other clones](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository). Participant names, room links and session tokens are also excluded from snapshots.
- For local development leave both STUDY_REPO and STUDY_TOKEN unset. PDFs and latest results then use `.study-data/` on disk. Keep local development off public networks when running without an upload password.

See the [Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) for custom domain and deployment changes.
