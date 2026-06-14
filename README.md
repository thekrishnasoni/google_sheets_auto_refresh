# Google Sheets Auto-Refresh System using Google Apps Script

This tutorial details how to set up an automated refresh system in Google Sheets to pull fresh data from external web APIs (such as stock prices, option chains, or news feeds) at regular intervals (e.g. every minute).

## The Cache Problem in Google Sheets

When you use functions like `=IMPORTDATA(url)`, `=IMPORTXML(url)`, or `=IMPORTHTML(url)`, Google Sheets caches the response on its servers to save bandwidth and compute resources. This cache typically lasts **up to 2 hours**. 

Even if you reopen your sheet or reload the page, Google Sheets will often display the cached data rather than fetching it fresh, which is a significant problem when tracking live stock markets.

## The Solution: Dependency Cache-Busting

To bypass this caching mechanism, we can do two things:
1. **Append a unique query parameter** to our API URL (e.g. `https://api.example.com/data?nocache=1700000000000`). Since the URL changes, Google Sheets is forced to fetch the new page.
2. **Link the URL calculation to a cell dependency**. By making the URL formula depend on a cell (e.g., `A1`), whenever the value in `A1` changes, Google Sheets is forced to re-evaluate all formulas referencing `A1`.

Our Apps Script changes the value of cell `A1` every minute, forcing all dependent import formulas to refresh automatically.

---

## Step-by-Step Setup Guide

### Step 1: Open the Apps Script Editor
1. Open your Google Sheet.
2. In the top menu, select **Extensions** -> **Apps Script**.
3. Delete any code in the editor window.

### Step 2: Paste the Code
1. Copy the code from the [auto_refresh.js](auto_refresh.js) file.
2. Paste it into the Apps Script editor window.
3. Save the project (click the **Save** floppy disk icon or press `Ctrl+S` / `Cmd+S`). You can rename the project to "Stock Auto-Refresh".

### Step 3: Configure your Sheet Name and Cell
Look at the top of the script code:
```javascript
var SHEET_NAME = "Sheet1";        // Change to your sheet's tab name
var REFRESH_CELL = "A1";          // Cell to trigger refreshes
```
Make sure `SHEET_NAME` matches the name of your tab (e.g. "Sheet1" or "Dashboard") and `REFRESH_CELL` is an empty cell you don't use for other data.

### Step 4: Add the Custom Formula to your Sheet
Go back to your Google Sheet and change your import formulas to use the `customImportData` wrapper.

**Before:**
```text
=IMPORTDATA("https://api.example.com/stock-quotes")
```

**After (with Auto-Refresh):**
```text
=IMPORTDATA(customImportData("https://api.example.com/stock-quotes", $A$1))
```
*Note: The second parameter `$A$1` points to your `REFRESH_CELL`. When the script changes `A1`'s value, this formula will instantly trigger a new web fetch.*

### Step 5: Install the Trigger
There are two ways to activate the automation:

#### Option A: Use the custom menu (easiest)
1. Reload your Google Sheet.
2. You will see a new menu item called **Stock Tools** appear next to "Help" in the top bar.
3. Click **Stock Tools** -> **Install Auto-Refresh (Every 1 Min)**.
4. Google will ask you to authorize permissions. Click **Review Permissions**, select your account, click **Advanced** -> **Go to Stock Auto-Refresh (unsafe)**, and select **Allow**.
5. Once authorized, click the menu item again to install the trigger.

#### Option B: Run via the Apps Script editor
1. In the Apps Script editor, select the function `setupAutoRefreshTrigger` in the dropdown menu at the top.
2. Click **Run**.
3. Authorize the permissions when prompted.

---

## Optimizing for Quotas (Market Hours)

Google Apps Script limits free accounts to **20,000 URL fetches per day** and trigger runtime quotas. 

To prevent running out of quota when markets are closed (such as overnight or on weekends), the script includes a `checkMarketHoursAndRefresh()` function. It checks the time in **Indian Standard Time (IST)** and only refreshes the sheet if:
- The day is a weekday (Monday to Friday).
- The time is between **09:15 AM** and **03:30 PM IST**.

Outside of these hours, the script skips execution, conserving your daily API call limits.

---

## Disclaimer

This tutorial is for educational and research purposes only. Automating highly frequent requests in Google Sheets may hit Google Apps Script daily quota limits. The developers are not responsible for any financial decisions or actions taken based on data fetched using this system.
