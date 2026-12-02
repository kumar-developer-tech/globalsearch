// revenue.gs — Logs GlobeSearch queries and returns simulated/estimated metrics

const SHEET_NAME = 'SearchLog';
const ESTIMATED_RATE_PER_SEARCH = 0.001; // Simulated estimate only ($0.001 per logged search)

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = (params.action || 'stats').toLowerCase();

  if (action === 'log') {
    const query = String(params.q || '').trim().slice(0, 200);
    const source = String(params.source || 'globesearch').trim().slice(0, 60);
    const result = logSearch_(query, source);
    return jsonResponse_(result);
  }

  return jsonResponse_(getStats_());
}

function doPost(e) {
  let payload = {};
  try {
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }
  } catch (err) {
    payload = {};
  }

  const query = String(payload.q || '').trim().slice(0, 200);
  const source = String(payload.source || 'globesearch').trim().slice(0, 60);
  const result = logSearch_(query, source);
  return jsonResponse_(result);
}

function getOrCreateSheet_() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty('SHEET_ID');
  let ss;

  if (spreadsheetId) {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } else {
    ss = SpreadsheetApp.create('GlobeSearch Revenue & Analytics');
    props.setProperty('SHEET_ID', ss.getId());
  }

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Timestamp', 'Query', 'Source']);
  }
  return sheet;
}

function logSearch_(query, source) {
  const sheet = getOrCreateSheet_();
  sheet.appendRow([new Date().toISOString(), query, source]);
  return getStats_();
}

function getStats_() {
  const sheet = getOrCreateSheet_();
  const lastRow = sheet.getLastRow();
  const totalSearches = Math.max(0, lastRow - 1);
  const estimatedRevenue = Number((totalSearches * ESTIMATED_RATE_PER_SEARCH).toFixed(4));

  return {
    ok: true,
    totalSearches: totalSearches,
    estimatedRevenue: estimatedRevenue,
    currency: 'USD',
    note: 'Simulated estimate only — not real ad or payout revenue.'
  };
}

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
