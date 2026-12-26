const VISITS_TAB = "Visits";
const SUMMARY_TAB = "Summary";
const DUPLICATE_WINDOW_SECONDS = 20;

function setupVisitLogger() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("Open this script from the visitor log spreadsheet, then run setupVisitLogger.");
  }

  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", spreadsheet.getId());
  if (spreadsheet.getSpreadsheetTimeZone() !== "Etc/UTC") {
    spreadsheet.setSpreadsheetTimeZone("Etc/UTC");
  }
  getOrCreateVisitsSheet_(spreadsheet);
  getOrCreateSummarySheet_(spreadsheet);
}

function doGet() {
  return ContentService.createTextOutput("Portfolio visit logger is ready.")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(event) {
  const visit = validateVisit_(event && event.parameter);
  if (!visit) {
    return textResponse_("ignored");
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return textResponse_("busy");
  }

  try {
    const cache = CacheService.getScriptCache();
    const dedupeKey = createDedupeKey_(visit.visitId, visit.page);
    if (cache.get(dedupeKey)) {
      return textResponse_("duplicate ignored");
    }

    const spreadsheetId = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
    if (!spreadsheetId) throw new Error("Run setupVisitLogger from the Apps Script editor first.");
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    if (spreadsheet.getSpreadsheetTimeZone() !== "Etc/UTC") {
      spreadsheet.setSpreadsheetTimeZone("Etc/UTC");
    }
    const visitsSheet = getOrCreateVisitsSheet_(spreadsheet);
    getOrCreateSummarySheet_(spreadsheet);
    visitsSheet.appendRow([new Date(), visit.visitId, visit.page, visit.referrer, visit.device]);
    cache.put(dedupeKey, "1", DUPLICATE_WINDOW_SECONDS);
    return textResponse_("recorded");
  } catch (error) {
    console.error(error);
    return textResponse_("not recorded");
  } finally {
    lock.releaseLock();
  }
}

function validateVisit_(parameters) {
  if (!parameters) return null;

  const visitId = String(parameters.visit_id || "");
  const page = String(parameters.page || "");
  const referrer = String(parameters.referrer || "direct");
  const device = String(parameters.device || "");

  if (!/^[a-zA-Z0-9-]{8,80}$/.test(visitId)) return null;
  if (!page.startsWith("/") || page.length > 180 || page.startsWith("//")) return null;
  if (!/^[a-zA-Z0-9.-]{1,120}$/.test(referrer)) return null;
  if (!["mobile", "tablet", "desktop"].includes(device)) return null;

  return { visitId: visitId, page: page, referrer: referrer, device: device };
}

function createDedupeKey_(visitId, page) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    visitId + "|" + page,
    Utilities.Charset.UTF_8
  );
  return "visit_" + Utilities.base64EncodeWebSafe(bytes).slice(0, 48);
}

function getOrCreateVisitsSheet_(spreadsheet) {
  let sheet = spreadsheet.getSheetByName(VISITS_TAB);
  if (!sheet) sheet = spreadsheet.insertSheet(VISITS_TAB);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 5).setValues([[
      "Timestamp (UTC)",
      "Anonymous session",
      "Page path",
      "Referrer domain",
      "Device class"
    ]]);
    sheet.setFrozenRows(1);
    sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm:ss");
    sheet.getRange("A1:E1").setFontWeight("bold");
  }

  return sheet;
}

function getOrCreateSummarySheet_(spreadsheet) {
  let sheet = spreadsheet.getSheetByName(SUMMARY_TAB);
  if (!sheet) sheet = spreadsheet.insertSheet(SUMMARY_TAB);

  if (sheet.getLastRow() === 0) {
    sheet.getRange("A1:B4").setValues([
      ["Metric", "Value"],
      ["Page visits", "=COUNTA(Visits!A2:A)"],
      ["Anonymous sessions", "=IFERROR(COUNTA(UNIQUE(FILTER(Visits!B2:B,Visits!B2:B<>\"\"))),0)"],
      ["Visits today (UTC)", "=COUNTIFS(Visits!A2:A,\">=\"&TODAY(),Visits!A2:A,\"<\"&TODAY()+1)"]
    ]);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:B1").setFontWeight("bold");
    sheet.autoResizeColumns(1, 2);
  }

  return sheet;
}

function textResponse_(message) {
  return ContentService.createTextOutput(JSON.stringify({ status: message }))
    .setMimeType(ContentService.MimeType.JSON);
}
