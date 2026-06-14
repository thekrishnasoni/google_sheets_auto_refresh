/**
 * Google Sheets Auto-Refresh System using Google Apps Script
 *
 * This script forces Google Sheets to fetch fresh data for custom import formulas
 * (such as IMPORTDATA, IMPORTXML, or IMPORTHTML) by changing a cell dependency at regular intervals.
 * It also optimizes quota usage by limiting refreshes to Indian Stock Market hours.
 */

// Configuration
var SHEET_NAME = "Sheet1";        // Change to the name of your specific sheet
var REFRESH_CELL = "A1";          // Cell used as the trigger dependency (e.g. A1)

/**
 * Custom function that appends a cache-buster parameter to a URL.
 * In your sheet, use it like: =IMPORTDATA(customImportData("https://api.example.com/data"))
 *
 * @param {string} url The base URL to fetch.
 * @param {number} trigger Cell reference to the refresh cell (e.g. $A$1) to establish dependency.
 * @return {string} The modified URL with cache-buster.
 * @customfunction
 */
function customImportData(url, trigger) {
  var timestamp = new Date().getTime();
  var separator = url.indexOf('?') !== -1 ? '&' : '?';
  return url + separator + "nocache=" + timestamp;
}

/**
 * Modifies the value of the REFRESH_CELL to force recalculation of dependent formulas.
 */
function forceRefresh() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    Logger.log("Error: Sheet named '" + SHEET_NAME + "' not found.");
    return;
  }
  
  var cell = sheet.getRange(REFRESH_CELL);
  var currentValue = cell.getValue();
  
  // Toggle the value to trigger recalculation
  if (typeof currentValue === "number") {
    cell.setValue(currentValue + 1);
  } else {
    cell.setValue(1);
  }
  
  Logger.log("Refresh cell " + REFRESH_CELL + " updated at " + new Date().toString());
}

/**
 * Checks if the current time is within Indian Stock Market hours (Mon-Fri, 09:15 to 15:30 IST).
 * If it is, triggers the sheet refresh.
 */
function checkMarketHoursAndRefresh() {
  var now = new Date();
  
  // Convert current time to India Standard Time (IST) timezone
  var istTimeStr = Utilities.formatDate(now, "GMT+5:30", "u w HH mm");
  var parts = istTimeStr.split(" ");
  
  var dayOfWeek = parseInt(parts[0], 10); // 1 = Monday, 7 = Sunday
  var hour = parseInt(parts[2], 10);
  var minute = parseInt(parts[3], 10);
  
  // Market runs Monday to Friday (1 to 5)
  if (dayOfWeek >= 1 && dayOfWeek <= 5) {
    var totalMinutes = (hour * 60) + minute;
    var marketStart = (9 * 60) + 15; // 09:15 AM
    var marketEnd = (15 * 60) + 30;  // 03:30 PM
    
    if (totalMinutes >= marketStart && totalMinutes <= marketEnd) {
      Logger.log("Within market hours. Refreshing sheet...");
      forceRefresh();
    } else {
      Logger.log("Outside trading hours. Skip refresh.");
    }
  } else {
    Logger.log("Weekend. Skip refresh.");
  }
}

/**
 * Creates a time-driven trigger to run the checkMarketHoursAndRefresh function every minute.
 * Run this function once from the editor to set up automation.
 */
function setupAutoRefreshTrigger() {
  // Clear any existing triggers first to prevent duplicates
  clearAllTriggers();
  
  // Create a time-driven trigger to run every minute
  ScriptApp.newTrigger("checkMarketHoursAndRefresh")
    .timeBased()
    .everyMinutes(1)
    .create();
    
  Logger.log("Auto-refresh trigger successfully installed.");
}

/**
 * Deletes all triggers associated with the active script.
 */
function clearAllTriggers() {
  var allTriggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < allTriggers.length; i++) {
    ScriptApp.deleteTrigger(allTriggers[i]);
  }
  Logger.log("All triggers cleared.");
}

/**
 * Custom menu to allow manually triggering refreshes and trigger installations.
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu("Stock Tools")
    .addItem("Refresh Data Now", "forceRefresh")
    .addSeparator()
    .addItem("Install Auto-Refresh (Every 1 Min)", "setupAutoRefreshTrigger")
    .addItem("Stop Auto-Refresh", "clearAllTriggers")
    .addToUi();
}
