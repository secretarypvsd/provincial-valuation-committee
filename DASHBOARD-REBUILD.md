# Dashboard rebuild

- Primary source: original Google Sheets, tab `ผู้ทรงคุณวุฒิ`.
- Spreadsheet ID: `1nKmFlpb92ksITl1OVeMtjxfgYYZC63OjPImJ95L_JKs`.
- GID: `513917908` (retained from the existing repository's app.js configuration).
- Backup: existing `data.js` retained unchanged as offline fallback.
- New entry page: `dashboard.html`.
- Assets: `dashboard-new.css`, `dashboard-new.js`.
- Development branch: `dashboard-rebuild-20261208`.

The new page attempts to load the Google Sheets CSV endpoint in the visitor's browser. The sheet must be readable by the browser; if that request fails, the page uses the retained `data.js` snapshot and shows a backup-mode status. The main branch and existing deployed page have not been modified.
