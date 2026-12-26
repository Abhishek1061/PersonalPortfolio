const VISITS_TAB = "Visits";
const SUMMARY_TAB = "Summary";
const DUPLICATE_WINDOW_SECONDS = 20;
const SHEET_TIME_ZONE = "Asia/Kolkata";
const TIMESTAMP_FORMAT = "dd/MM/yyyy hh:mm:ss AM/PM";

function setupVisitLogger() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("Open this script from the visitor log spreadsheet, then run setupVisitLogger.");
  }

  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", spreadsheet.getId());
  getOrCreateVisitsSheet_(spreadsheet);
  getOrCreateSummarySheet_(spreadsheet);
  configureIndiaTime_(spreadsheet);
  migrateLegacyUtcTimestamps_(spreadsheet);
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
    const visitsSheet = getOrCreateVisitsSheet_(spreadsheet);
    getOrCreateSummarySheet_(spreadsheet);
    configureIndiaTime_(spreadsheet);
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
      "Timestamp (IST)",
      "Anonymous session",
      "Page path",
      "Referrer domain",
      "Device class"
    ]]);
    sheet.setFrozenRows(1);
    sheet.getRange("A:A").setNumberFormat(TIMESTAMP_FORMAT);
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
      ["Visits today (IST)", "=COUNTIFS(Visits!A2:A,\">=\"&TODAY(),Visits!A2:A,\"<\"&TODAY()+1)"]
    ]);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:B1").setFontWeight("bold");
    sheet.autoResizeColumns(1, 2);
  }

  return sheet;
}

function configureIndiaTime_(spreadsheet) {
  if (spreadsheet.getSpreadsheetTimeZone() !== SHEET_TIME_ZONE) {
    spreadsheet.setSpreadsheetTimeZone(SHEET_TIME_ZONE);
  }

  const visitsSheet = spreadsheet.getSheetByName(VISITS_TAB);
  if (visitsSheet) {
    if (visitsSheet.getRange("A1").getValue() !== "Timestamp (IST)") {
      visitsSheet.getRange("A1").setValue("Timestamp (IST)");
    }
    visitsSheet.getRange("A:A").setNumberFormat(TIMESTAMP_FORMAT);
  }

  const summarySheet = spreadsheet.getSheetByName(SUMMARY_TAB);
  if (summarySheet && summarySheet.getRange("A4").getValue() !== "Visits today (IST)") {
    summarySheet.getRange("A4").setValue("Visits today (IST)");
  }
}

function migrateLegacyUtcTimestamps_(spreadsheet) {
  const properties = PropertiesService.getScriptProperties();
  const migrationKey = "UTC_TO_IST_MIGRATED_" + spreadsheet.getId();
  if (properties.getProperty(migrationKey)) return;

  const visitsSheet = spreadsheet.getSheetByName(VISITS_TAB);
  if (!visitsSheet || visitsSheet.getLastRow() < 2) return;

  const timestampRange = visitsSheet.getRange(2, 1, visitsSheet.getLastRow() - 1, 1);
  const timestamps = timestampRange.getValues();
  const offsetMilliseconds = (5 * 60 + 30) * 60 * 1000;
  let convertedCount = 0;

  const convertedTimestamps = timestamps.map(([timestamp]) => {
    if (timestamp instanceof Date && !Number.isNaN(timestamp.getTime())) {
      convertedCount += 1;
      return [new Date(timestamp.getTime() + offsetMilliseconds)];
    }
    return [timestamp];
  });

  if (convertedCount === 0) return;

  timestampRange.setValues(convertedTimestamps);
  SpreadsheetApp.flush();
  properties.setProperty(migrationKey, new Date().toISOString());
  console.log("Converted " + convertedCount + " legacy UTC timestamps to IST.");
}

function textResponse_(message) {
  return ContentService.createTextOutput(JSON.stringify({ status: message }))
    .setMimeType(ContentService.MimeType.JSON);
}
