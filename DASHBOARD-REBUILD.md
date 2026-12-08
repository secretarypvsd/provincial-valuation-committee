# Dashboard rebuild — secure access

- Primary source: private Google Sheets tab `ผู้ทรงคุณวุฒิ`.
- Spreadsheet ID and GID are retained only in the trusted backend configuration, not in public browser code.
- Administrator / data owner: `secretarypvsd@gmail.com`.
- Access model: Google-account allowlist (individual email addresses); dashboard users are read-only.
- Public fallback file `data.js` is removed from this development branch and is no longer loaded by `dashboard.html`.
- Browser-side direct CSV access is disabled. The dashboard fails closed until an authenticated backend is deployed and configured.
- Existing `data.js` on `main` and the live website are unchanged pending review and explicit publication approval.
- Development branch: `dashboard-rebuild-20261208`.

## Required deployment work

1. Deploy an authenticated backend (for example, Cloud Run with Google Identity Services ID-token verification) that validates token signature, issuer, audience, expiry, verified email, and allowlist membership on every request.
2. Store the spreadsheet ID, GID, allowlist, and service credentials only in server-side configuration / Secret Manager. Do not put secrets or a public CSV URL in client JavaScript.
3. Grant the backend read-only access to the source sheet. Keep edit permission restricted to the data owner and designated data stewards.
4. Configure the frontend with the backend URL and OAuth client ID, then test allowed and denied accounts, token expiry, data freshness, and fallback behavior.
5. Remove the public backup from the production branch only after confirming no other production pages depend on it. If the repository has been public, deleting a file in a new commit does not erase copies from Git history or forks; assess repository visibility and history cleanup before treating the data as confidential.
6. Do not merge to `main` or publish until the owner approves after testing.
