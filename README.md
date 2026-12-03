# Bookish Talents — Complete Creative Marketplace & Community

Bookish Talents is an editorial, Y2K-scrapbook-inspired creative marketplace and community connecting independent authors, publishers, and bookish artists/professionals.

---

## 1. Architecture & Security Notes

- **Frontend:** Vanilla HTML5, CSS3, and ES6+ JavaScript designed for full-width edge-to-edge hosting on **GitHub Pages**.
- **Backend:** Google Apps Script Web App (`google-apps-script/*.gs`) acting as the sole API gateway.
- **Databases:** Four isolated Google Spreadsheets (`Admin Database`, `Private Accounts Database`, `Private Wishlist Database`, `Private Messaging Database`) plus individual spreadsheets auto-generated per approved creator.
- **Media Storage:** Automatic Google Drive folder provisioning (`Bookish Talents Images/Creator_001/{Profile, Premades, Services}`).
- **Payments:** Manual PayPal invoicing workflow controlled by Admin (`Pending Invoice` -> `Invoice Sent` -> `Paid` -> `Activated`). No PayPal API keys or automated payment webhooks are used.
- **Apps Script Auth Note:** Google Apps Script does not natively expose browser `HttpOnly` cookies on cross-origin GitHub Pages calls; therefore, the frontend stores a short-lived opaque session token (`localStorage`) whose SHA-256 hash is validated server-side against `Sessions` on every request, alongside iterated HMAC-SHA256 salted password hashes and `CacheService` login throttling. Before scaling to high-volume public traffic, consider migrating authentication to an OAuth/OIDC provider or dedicated auth service.

---

## 2. Step-by-Step Deployment Instructions

### Step 1: Create the Four Core Google Sheets Databases
Create **4 separate Google Spreadsheets** in your Google Drive and create the exact tabs and Row 1 column headers below:

#### Spreadsheet A: `Bookish Talents — Admin Database`
1. **`Creators`**: `CreatorID`, `CreatorName`, `Username`, `Tagline`, `Bio`, `ProfileImage`, `CommissionStatus`, `ProfileURL`, `Instagram`, `Website`, `PublicEmail`, `SpreadsheetID`, `AccountStatus`, `IsVerified`, `VerificationStatus`, `FreeSlots`, `ManualBonusSlots`, `CreatedAt`, `UpdatedAt`
2. **`Authors`**: `AuthorID`, `FullName`, `Email`, `AccountStatus`, `CreatedAt`, `UpdatedAt`, `LastLogin`
3. **`CreatorApplications`**: `ApplicationID`, `ApplicantName`, `Email`, `UsernamePreference`, `Introduction`, `ServicesOffered`, `ServiceCategories`, `PortfolioURL`, `Instagram`, `AdditionalInformation`, `ApplicationStatus`, `SubmittedAt`, `ReviewedAt`, `AdminNotes`
4. **`VerificationRequests`**: `RequestID`, `CreatorID`, `ApplicantDetails`, `PortfolioURL`, `SupportingLinks`, `Explanation`, `Status`, `RequestedAt`, `ReviewedAt`, `AdminNotes`
5. **`Categories`**: `CategoryID`, `CategoryName`, `CategoryType`, `Description`, `Active`, `DisplayOrder`
   - Seed the 12 Premade categories (`Book Covers`, `Character Art`, `Portrait Illustrations`, `Book Maps`, `Author Branding`, `Logos & Brand Assets`, `Social Media Templates`, `Bookish Merchandise`, `Bookmarks & Stickers`, `PR Box Designs`, `Website Templates`, `Other Designs`) with `CategoryType = Premade` and `Active = true`.
   - Seed the 12 Service categories (`Branding & Design`, `Book Covers & Illustration`, `Editing & Proofreading`, `Formatting & Typesetting`, `Audio & Voice`, `Marketing & Promotion`, `Website & Technical`, `Merchandise & Print`, `Publishing Assistance`, `Writing & Creative`, `Events & Author Support`, `Other Services`) with `CategoryType = Service` and `Active = true`.
6. **`FeaturedRequests`**: `RequestID`, `CreatorID`, `ItemType`, `ItemID`, `Amount`, `Currency`, `DurationDays`, `InvoiceID`, `InvoiceDate`, `InvoiceReference`, `PaymentStatus`, `RequestStatus`, `RequestedAt`, `InvoiceSentAt`, `PaidAt`, `ActivatedAt`, `ExpiresAt`, `AdminNotes`
7. **`SlotPurchaseRequests`**: `RequestID`, `CreatorID`, `PackageName`, `AdditionalSlots`, `Amount`, `Currency`, `DurationDays`, `InvoiceID`, `InvoiceDate`, `InvoiceReference`, `PaymentStatus`, `RequestStatus`, `RequestedAt`, `InvoiceSentAt`, `PaidAt`, `ActivatedAt`, `ExpiresAt`, `AdminNotes`
8. **`SlotPackages`**: `PackageID`, `CreatorID`, `RequestID`, `AdditionalSlots`, `ActivatedAt`, `ExpiresAt`, `Status`, `CreatedAt`
9. **`ActivityFeed`**: `ActivityID`, `ActivityType`, `CreatorID`, `ItemType`, `ItemID`, `Title`, `Description`, `ImageURL`, `CreatedAt`, `Visibility`, `Status`
10. **`Newsletter`**: `Email`, `SignupDate`, `Status`
11. **`ContactEnquiries`**: `EnquiryID`, `Name`, `Email`, `Subject`, `Message`, `Timestamp`, `Status`
12. **`AdminActivityLog`**: `LogID`, `AdminID`, `Action`, `TargetType`, `TargetID`, `Timestamp`, `Details`

#### Spreadsheet B: `Bookish Talents — Private Accounts Database`
1. **`Accounts`**: `UserID`, `CreatorID`, `AuthorID`, `Username`, `Email`, `PasswordHash`, `PasswordSalt`, `PasswordAlgorithm`, `Role`, `AccountStatus`, `CreatedAt`, `LastLogin`, `PasswordResetRequired`
2. **`Sessions`**: `SessionID`, `UserID`, `SessionTokenHash`, `CreatedAt`, `ExpiresAt`, `LastActivity`, `Status`
3. **`PasswordResetTokens`**: `ResetID`, `UserID`, `TokenHash`, `CreatedAt`, `ExpiresAt`, `Used`

#### Spreadsheet C: `Bookish Talents — Private Wishlist Database`
1. **`Wishlist`**: `WishlistID`, `AuthorID`, `ItemType`, `ItemID`, `CreatorID`, `CreatedAt`

#### Spreadsheet D: `Bookish Talents — Private Messaging Database`
1. **`Conversations`**: `ConversationID`, `AuthorID`, `CreatorID`, `RelatedItemType`, `RelatedItemID`, `CreatedAt`, `LastMessageAt`, `Status`
2. **`Messages`**: `MessageID`, `ConversationID`, `SenderID`, `SenderRole`, `MessageText`, `Timestamp`, `ReadStatus`
3. **`MessageReports`**: `ReportID`, `MessageID`, `ReportedBy`, `Reason`, `Timestamp`, `Status`, `AdminNotes`

---

### Step 2: Create the Google Drive Root Folder
1. Create a folder in Google Drive named **`Bookish Talents Images`**.
2. Copy its Folder ID from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
3. Keep the root folder private; the Apps Script backend automatically sets `ANYONE_WITH_LINK` view permission only on approved public listing/profile images as they are uploaded.

---

### Step 3: Set Up the Central Google Apps Script Project
1. Go to [script.google.com](https://script.google.com) and create a **New Project** named `Bookish Talents Backend`.
2. Add all `.gs` files from `google-apps-script/`:
   - `Code.gs`, `Config.gs`, `Auth.gs`, `Authors.gs`, `Applications.gs`, `Creators.gs`, `Premades.gs`, `Services.gs`, `Wishlist.gs`, `Messaging.gs`, `Admin.gs`, `ImageUploads.gs`, `Payments.gs`, `ActivityFeed.gs`, `Utilities.gs`.
3. Open **Project Settings -> Script Properties** and add:
   - `ADMIN_DB_ID` = Spreadsheet A ID
   - `ACCOUNTS_DB_ID` = Spreadsheet B ID
   - `WISHLIST_DB_ID` = Spreadsheet C ID
   - `MESSAGING_DB_ID` = Spreadsheet D ID
   - `DRIVE_ROOT_FOLDER_ID` = `Bookish Talents Images` Folder ID
   - `FRONTEND_BASE_URL` = Your GitHub Pages URL (e.g., `https://yourusername.github.io/bookish-talents`)

---

### Step 4: Create the First Admin Account Securely
Run this temporary one-off setup function inside the Apps Script editor (then delete the function once run):
```javascript
function seedFirstAdmin() {
  const passRec = Utils.createPasswordRecord("ChangeThisStrongAdminPassword123!");
  const accSheet = CONFIG.getAccountsDb().getSheetByName("Accounts");
  Utils.appendObject(accSheet, {
    UserID: "USR_ADMIN_001",
    CreatorID: "",
    AuthorID: "",
    Username: "admin",
    Email: "admin@bookishtalents.com",
    PasswordHash: passRec.PasswordHash,
    PasswordSalt: passRec.PasswordSalt,
    PasswordAlgorithm: passRec.PasswordAlgorithm,
    Role: "Admin",
    AccountStatus: "Active",
    CreatedAt: Utils.nowIso(),
    LastLogin: "",
    PasswordResetRequired: "false"
  });
}
```

---

### Step 5: Deploy Apps Script & Publish to GitHub Pages
1. In Apps Script, click **Deploy -> New deployment -> Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
2. Copy the Web App URL (`https://script.google.com/macros/s/.../exec`) and paste it into `js/config.js` as `API_BASE_URL`.
3. Push the `bookish-talents/` frontend files (`index.html`, all `.html` files, `css/`, `js/`) to your GitHub repository and enable **Settings -> Pages -> Deploy from branch (`main` / `/root`)**.
