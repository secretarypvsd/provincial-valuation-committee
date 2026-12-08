# PVSD Committee API (private backend)

This service is designed for Cloud Run. It does not expose the spreadsheet publicly and does not accept unauthenticated requests to the data endpoint.

## Security model
- Frontend signs in with Google Identity Services and sends a Google ID token as a Bearer token.
- Backend verifies the token signature, issuer, expiry and audience using Google's auth library.
- Only verified email addresses in `ALLOWED_EMAILS` are allowed.
- The spreadsheet is read through the Cloud Run service identity (Application Default Credentials), not a public CSV URL.
- Grant the Cloud Run service account **Viewer** access to the spreadsheet only.
- Keep sheet edit access restricted to the owner and designated editors.
- Do not commit service-account keys, OAuth client secrets, tokens, or the production allowlist to Git.

## Deploy checklist
1. Create/select a Google Cloud project and enable Cloud Run, Cloud Build, and Google Sheets API.
2. Create a Web OAuth client in Google Auth Platform / Credentials. Add the final GitHub Pages origin to Authorized JavaScript origins. The OAuth client ID is public configuration; its client secret must never go in frontend code.
3. Deploy this folder to Cloud Run. Use the Cloud Run runtime service account; grant that service account Viewer access to the source spreadsheet.
4. Set environment variables: `GOOGLE_OAUTH_CLIENT_ID`, `SPREADSHEET_ID`, `SHEET_RANGE`, and `ALLOWED_EMAILS`. Keep the email allowlist in protected deployment configuration, not in a public repository.
5. Configure Cloud Run ingress/networking and CORS to accept only the final GitHub Pages origin. Do not enable unauthenticated access as a substitute for app-level token verification; the service must be reachable by the browser, while the API itself enforces ID-token authorization.
6. Set the frontend's OAuth client ID and API base URL. Test: allowed account, non-allowlisted account, signed-out request, expired token, and Sheets permission denial.
7. Do not merge to `main` until tests pass and the owner approves.

## Endpoints
- `GET /health`: health check only; no private data.
- `GET /api/committee`: requires `Authorization: Bearer <Google ID token>`; returns read-only normalized records.

## Frontend configuration
Edit `auth-config.js` on the deployment branch and set:
- `googleClientId`: the Web OAuth client ID (not a client secret).
- `apiBaseUrl`: the deployed Cloud Run service URL.

These values are public browser configuration. Never add OAuth client secrets, service-account JSON, private keys, ID tokens, or other credentials to the repository.

## CORS
Set `ALLOWED_ORIGIN` to the exact GitHub Pages origin (no path and no trailing slash), for example `https://secretarypvsd.github.io`. CORS is an additional browser restriction, not a replacement for token verification and the email allowlist.
