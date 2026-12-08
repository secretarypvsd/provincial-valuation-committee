'use strict';
const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const { google } = require('googleapis');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGIN && origin !== ALLOWED_ORIGIN) return res.status(403).end();
  if (origin && ALLOWED_ORIGIN && origin === ALLOWED_ORIGIN) {
    res.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});
app.use(express.json({ limit: '32kb' }));

const PORT = process.env.PORT || 8080;
const CLIENT_ID = process.env.GOOGLE_OAUTH_CLIENT_ID;
const SHEET_ID = process.env.SPREADSHEET_ID;
const SHEET_RANGE = process.env.SHEET_RANGE || "'ผู้ทรงคุณวุฒิ'!A:G";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '';
const ALLOWLIST = new Set((process.env.ALLOWED_EMAILS || 'secretarypvsd@gmail.com')
  .split(',').map(x => x.trim().toLowerCase()).filter(Boolean));
const authClient = new OAuth2Client(CLIENT_ID);

function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

async function requireAllowedGoogleUser(req, res, next) {
  try {
    if (!CLIENT_ID) return fail(res, 503, 'ระบบยังตั้งค่า Google OAuth ไม่ครบ');
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer (.+)$/i);
    if (!match) return fail(res, 401, 'กรุณาเข้าสู่ระบบด้วยบัญชี Google');
    const ticket = await authClient.verifyIdToken({ idToken: match[1], audience: CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload || payload.email_verified !== true || !payload.email) {
      return fail(res, 401, 'ไม่สามารถยืนยันบัญชี Google ได้');
    }
    const email = payload.email.toLowerCase();
    if (!ALLOWLIST.has(email)) return fail(res, 403, 'บัญชีนี้ยังไม่ได้รับอนุญาตให้เข้าถึงข้อมูล');
    req.user = { email };
    next();
  } catch (err) {
    console.error('Authentication failed:', err.message);
    return fail(res, 401, 'การยืนยันตัวตนไม่สำเร็จ กรุณาเข้าสู่ระบบใหม่');
  }
}

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/api/committee', requireAllowedGoogleUser, async (req, res) => {
  try {
    if (!SHEET_ID) return fail(res, 503, 'ระบบยังไม่ได้ตั้งค่าแหล่งข้อมูล');
    const sheets = google.sheets({ version: 'v4' });
    const result = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: SHEET_RANGE,
      valueRenderOption: 'FORMATTED_VALUE',
      dateTimeRenderOption: 'FORMATTED_STRING'
    });
    const rows = result.data.values || [];
    if (rows.length < 2) return res.json({ records: [], count: 0, source: 'google-sheets' });
    const records = rows.slice(1).filter(row => row[1] && row[2]).map((row, index) => ({
      id: String(row[0] || index + 1),
      province: String(row[1] || '').trim(),
      name: String(row[2] || '').trim(),
      qualification: String(row[3] || '').trim(),
      expertise: String(row[4] || '').trim(),
      appointed: normalizeDate(row[5]),
      expires: normalizeDate(row[6])
    }));
    res.set('Cache-Control', 'no-store, private');
    return res.json({ records, count: records.length, source: 'google-sheets', requestedBy: req.user.email });
  } catch (err) {
    console.error('Sheets read failed:', err.message);
    return fail(res, 502, 'ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้');
  }
});

function normalizeDate(value) {
  if (!value) return '';
  const s = String(value).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    let year = Number(m[3]); if (year > 2400) year -= 543;
    return year + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    let year = Number(m[1]); if (year > 2400) year -= 543;
    return year + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  }
  return '';
}

app.listen(PORT, () => console.log('PVSD committee API listening on', PORT));
