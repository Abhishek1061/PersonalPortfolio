const VISITS_TAB = "Visits";
const SUMMARY_TAB = "Summary";
const CONTACTS_TAB = "Contact Requests";
const CONTACT_NOTIFICATION_EMAIL = "abhishekkadam1061@gmail.com";
const DUPLICATE_WINDOW_SECONDS = 20;
const SHEET_TIME_ZONE = "Asia/Kolkata";

function setupVisitLogger() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("Open this script from the visitor log spreadsheet, then run setupVisitLogger.");
  }

  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", spreadsheet.getId());
  getOrCreateVisitsSheet_(spreadsheet);
  getOrCreateSummarySheet_(spreadsheet);
  getOrCreateContactRequestsSheet_(spreadsheet);
  configureIndiaTime_(spreadsheet);
  migrateLegacyUtcTimestamps_(spreadsheet);
  MailApp.getRemainingDailyQuota();
}

function doGet() {
  return ContentService.createTextOutput("Portfolio visit logger is ready.")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(event) {
  const parameters = event && event.parameter;
  if (parameters && parameters.submission_type === "contact") {
    return handleContactSubmission_(parameters);
  }

  const visit = validateVisit_(parameters);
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

function handleContactSubmission_(parameters) {
  const requestId = String(parameters.request_id || "");
  const safeRequestId = /^[a-zA-Z0-9-]{16,80}$/.test(requestId) ? requestId : "";
  const contact = validateContact_(parameters);
  if (!contact) return contactResponse_("invalid", safeRequestId);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return contactResponse_("error", safeRequestId);

  try {
    const cache = CacheService.getScriptCache();
    const dedupeKey = createContactDedupeKey_(contact.requestId);
    if (cache.get(dedupeKey)) return contactResponse_("duplicate", safeRequestId);

    const spreadsheetId = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
    if (!spreadsheetId) throw new Error("Run setupVisitLogger from the Apps Script editor first.");
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = getOrCreateContactRequestsSheet_(spreadsheet);
    configureIndiaTime_(spreadsheet);
    sheet.appendRow([
      new Date(),
      safeSheetValue_(contact.name),
      safeSheetValue_(contact.email),
      safeSheetValue_(contact.topic),
      safeSheetValue_(contact.message)
    ]);
    cache.put(dedupeKey, "1", 60 * 60 * 6);
    try {
      sendContactNotification_(contact);
    } catch (notificationError) {
      console.error("Contact was saved, but the email notification failed: " + notificationError);
    }
    return contactResponse_("recorded", safeRequestId);
  } catch (error) {
    console.error(error);
    return contactResponse_("error", safeRequestId);
  } finally {
    lock.releaseLock();
  }
}

function sendContactNotification_(contact) {
  const topic = contact.topic || "(not provided)";
  const body = [
    "A new message was submitted through your portfolio contact form.",
    "",
    "Name: " + contact.name,
    "Email: " + contact.email,
    "Topic: " + topic,
    "",
    "Message:",
    contact.message,
    "",
    "The full submission is also saved in the Contact Requests sheet."
  ].join("\n");

  MailApp.sendEmail({
    to: CONTACT_NOTIFICATION_EMAIL,
    subject: "New portfolio contact from " + contact.name,
    body: body,
    replyTo: contact.email,
    name: "Portfolio contact form"
  });
}

function validateContact_(parameters) {
  if (!parameters || String(parameters.website || "").trim()) return null;

  const requestId = String(parameters.request_id || "");
  const name = cleanContactText_(parameters.name, false).trim();
  const email = cleanContactText_(parameters.email, false).trim();
  const topic = cleanContactText_(parameters.topic, false).trim();
  const message = cleanContactText_(parameters.message, true).trim();

  if (!/^[a-zA-Z0-9-]{16,80}$/.test(requestId)) return null;
  if (!name || name.length > 80) return null;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (topic.length > 120) return null;
  if (message.length < 10 || message.length > 4000) return null;

  return { requestId: requestId, name: name, email: email, topic: topic, message: message };
}

function cleanContactText_(value, preserveLineBreaks) {
  let text = String(value || "");
  text = preserveLineBreaks
    ? text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    : text.replace(/[\u0000-\u001F\u007F]/g, " ");
  return preserveLineBreaks ? text.replace(/\r\n?/g, "\n") : text;
}

function safeSheetValue_(value) {
  const text = String(value || "");
  return /^\s*[=+@-]/.test(text) ? "'" + text : text;
}

function createContactDedupeKey_(requestId) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    "contact|" + requestId,
    Utilities.Charset.UTF_8
  );
  return "contact_" + Utilities.base64EncodeWebSafe(bytes).slice(0, 48);
}

function contactResponse_(status, requestId) {
  const safeStatus = ["recorded", "duplicate", "invalid", "error"].includes(status) ? status : "error";
  const safeId = /^[a-zA-Z0-9-]{16,80}$/.test(String(requestId || "")) ? String(requestId) : "";
  const payload = JSON.stringify({ type: "portfolio-contact-response", status: safeStatus, requestId: safeId });
  return HtmlService.createHtmlOutput(
    "<!doctype html><html><head><meta charset=\"utf-8\"></head><body><script>window.top.postMessage(" +
    payload +
    ", \"*\");</script></body></html>"
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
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

function getOrCreateContactRequestsSheet_(spreadsheet) {
  let sheet = spreadsheet.getSheetByName(CONTACTS_TAB);
  if (!sheet) sheet = spreadsheet.insertSheet(CONTACTS_TAB);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 5).setValues([[
      "Timestamp (IST)",
      "Name",
      "Email",
      "Topic",
      "Message"
    ]]);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:E1").setFontWeight("bold");
    sheet.setColumnWidth(1, 175);
    sheet.setColumnWidth(2, 180);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidth(4, 220);
    sheet.setColumnWidth(5, 480);
    sheet.getRange("E:E").setWrap(true);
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
  }

  const contactsSheet = spreadsheet.getSheetByName(CONTACTS_TAB);
  if (contactsSheet) {
    if (contactsSheet.getRange("A1").getValue() !== "Timestamp (IST)") {
      contactsSheet.getRange("A1").setValue("Timestamp (IST)");
    }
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
