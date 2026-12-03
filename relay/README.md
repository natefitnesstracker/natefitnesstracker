# Optional: send without a GitHub account

Out of the box, the tracker's **Send** button opens a pre-filled GitHub issue, and a
GitHub Action saves it into `entries/`. That needs no setup, but each visitor must be
signed in to GitHub.

If visitors shouldn't need a GitHub account, deploy this small relay. It keeps the
GitHub token on Cloudflare's side, so the token is never visible in the web page.

1. **Make a token.** GitHub > Settings > Developer settings > Fine-grained tokens >
   Generate. Repository access: only `natefitnesstracker/natefitnesstracker`.
   Permissions: *Contents: Read and write*. Nothing else.
2. **Create the Worker.** Cloudflare dashboard (free plan is fine) > Workers & Pages >
   Create > "Hello World" Worker > Edit code. Paste `worker.js` and deploy.
3. **Add settings** on the Worker (Settings > Variables and Secrets):
   - `GITHUB_TOKEN` as a **Secret**: the token from step 1
   - `REPO`: `natefitnesstracker/natefitnesstracker`
   - `ALLOWED_ORIGIN`: where the page is hosted, e.g. `https://natefitnesstracker.github.io`
4. **Point the page at it.** In `index.html`, set `RELAY_URL` to the Worker's address
   (e.g. `https://fitness-relay.<you>.workers.dev`).

Note: anyone who can load the page can send entries through the relay. It only accepts
well-formed workouts from the allowed site, but it has no login.
