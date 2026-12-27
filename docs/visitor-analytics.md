# Google Sheets contact form and anonymous visit counts

The portfolio uses one Apps Script web app for two separate tabs in the same Google Sheet: anonymous page visits go to `Visits`, and messages from the bottom contact form go to `Contact Requests`. Contact rows contain a timestamp, name, email, optional topic, and message. Each saved contact also triggers an email notification to the portfolio email address, with the visitor's address set as Reply-To.

## Create and deploy the sheet logger

1. Create a new Google Sheet.
2. In that sheet, choose **Extensions > Apps Script**.
3. Replace the contents of `Code.gs` with the code in [`google-apps-script/Code.gs`](../google-apps-script/Code.gs), then save it.
4. Select `setupVisitLogger` in the function menu and click **Run**. Approve the requested spreadsheet and email-sending access. This stores the sheet ID in Apps Script properties and creates the `Visits`, `Summary`, and `Contact Requests` tabs.
5. Choose **Deploy > New deployment**, select **Web app**, set **Execute as** to your account, and set **Who has access** to **Anyone**. Deploy and authorize the script.
6. Copy the web app URL. It should start with `https://script.google.com/macros/s/` and end in `/exec`.
7. Put that URL in the `endpoint` field in [`data/analytics-config.json`](../data/analytics-config.json), then commit and push the change.

The sheet uses India Standard Time (`Asia/Kolkata`), and the Summary tab's "Visits today (IST)" count follows the Indian calendar day. Timestamp cells are stored as date values; Google Sheets controls their display when a column has a typed date format. On the first `setupVisitLogger` run after installing this version, existing visit timestamps from the earlier UTC logger are moved forward by 5 hours 30 minutes once. Repeated loads of the same page in the same session within 20 seconds are ignored. Contact submissions are de-duplicated by request ID.

## Update the deployed logger

The live Apps Script deployment is separate from this GitHub repository, so pushing a change here does not update the running logger or contact form. To apply an updated `Code.gs`, replace the code in the Apps Script editor and save it. Run `setupVisitLogger` once to create and format the contact tab (it preserves existing visit and summary data), then open **Deploy > Manage deployments**, edit the active web app deployment, choose **New version**, and deploy. Google keeps the existing deployment URL when you update its version.

## Data and privacy

The visits logger receives only an ephemeral session ID, page path, referring domain, and mobile/tablet/desktop class. It does not receive names, email addresses, full referrer URLs, or IP addresses. The contact form intentionally collects the name, email, optional topic, and message the visitor enters. It stores them in `Contact Requests` and emails the same details to the portfolio owner for follow-up. The public endpoint is write-only; its response does not return sheet rows. Public traffic can still be automated or spam the endpoint, so treat visit counts as approximate.

## Exclude your own visits

In each browser you use to view the portfolio, open the site once with `?excludeVisits=1` at the end of the URL. The site stores the opt-out in that browser and removes the query from the address bar. To turn counting back on in that browser, use `?includeVisits=1`.

This setting is per browser profile. It does not identify you across devices, private browsing windows, or cleared site data.

If Google Workspace does not allow **Anyone** access for web apps, the public site cannot write to that deployment. In that case, use a separate analytics service designed for public browser events or an authenticated server endpoint.
