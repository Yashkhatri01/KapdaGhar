# KapdaGhar — Windows 7 Offline Setup Guide (2 GB RAM / 512 GB HDD)

This guide walks you through setting up **KapdaGhar** as a **100% offline, fast, single-icon desktop app** on a **Windows 7 (64-bit)** PC with **2 GB RAM** and a **512 GB HDD** — **no VS Code**, **no Linux**, and **no bootable pendrive**.

On first launch, a **brand-new empty SQLite database** (`C:\KapdaGhar\data\kapdaghar.db`) is created automatically with all tables initialized.

> **Why no Electron / no Vite dev server?**
> On 2 GB RAM + HDD, Electron and Vite eat 500–900 MB of RAM and take forever to start. Instead, KapdaGhar uses **one lightweight Node.js Express server** that serves the pre-built React frontend (`~1 MB`) AND the API on `http://127.0.0.1:5000`, opened inside **Chrome `--app` mode** (frameless desktop window, no tabs, no address bar). Total RAM usage is only **~180–280 MB** and startup takes **~1–2 seconds**.

---

## Step 0: Check Windows 7 Architecture (32-bit vs 64-bit)

On the Windows 7 PC:
1. Click **Start** → Right-click **Computer** → Click **Properties**.
2. Look at **System type**:
   - **64-bit Operating System** → use the **`x64`** downloads below.
   - **32-bit Operating System** → use the **`x86`** downloads below.

---

## Step 1: Build the Offline Bundle on Your Laptop

Do this on your laptop (where this KapdaGhar folder lives).

Open a normal terminal inside the `KapdaGhar` root folder and run:

```bash
bash offline-win7/prepare-bundle.sh
```

> If you are on **Windows laptop** instead of Linux, run **Git Bash** in the `KapdaGhar` folder and execute the exact same command:
> `bash offline-win7/prepare-bundle.sh`

This script automatically:
1. Builds the frontend with `VITE_API_URL=""` (same-origin) and `VITE_OFFLINE="true"` (disables Vercel analytics) targeting **Chrome 109**.
2. Creates a clean folder named **`KapdaGhar-Win7-Bundle/`** containing:
   ```
   KapdaGhar-Win7-Bundle/
    ├── KapdaGhar/
    │    ├── frontend/                  # Pre-built React app (~1 MB)
    │    ├── server/
    │    │    ├── package.json          # Win 7 compatible (Express 4 for Node 12)
    │    │    └── src/                  # Backend source code (Node 12 compatible)
    │    ├── data/                      # EMPTY! Fresh kapdaghar.db created on 1st run
    │    ├── start-kapdaghar.bat        # Starts backend + opens Chrome app window
    │    ├── launch-hidden.vbs          # Runs launcher silently (no black CMD window)
    │    ├── stop-kapdaghar.bat         # Stops background server
    │    ├── backup-db.bat              # One-click manual DB backup
    │    └── create-desktop-shortcut.vbs # Creates Desktop icon automatically
    └── installers/                     # Put downloaded Windows 7 installers here
   ```
3. Does **NOT** copy your laptop's dev database (`database/kapdaghar.db`) — so the shop PC starts completely fresh!

---

## Step 2: Download Windows 7 Installers (on Your Laptop)

Save these two installers inside **`KapdaGhar-Win7-Bundle/installers/`**:

### 1. Node.js v12.22.12 (Last LTS Supporting Windows 7 Officially)
- **64-bit (`x64`) — recommended if Win 7 is 64-bit:**
  https://nodejs.org/dist/v12.22.12/node-v12.22.12-x64.msi
- **32-bit (`x86`) — only if Win 7 is 32-bit:**
  https://nodejs.org/dist/v12.22.12/node-v12.22.12-x86.msi

> *(Alternative if you need newer Node: Node 13.14.0 at https://nodejs.org/dist/v13.14.0/node-v13.14.0-x64.msi — Node 14+ dropped official Windows 7 support.)*

### 2. Google Chrome 109 (Last Official Chrome Supporting Windows 7)
Download the **standalone offline installer** for Chrome **109.0.5414.120**:
- Search for **`Chrome 109 standalone offline installer 64-bit`** (file is typically named `ChromeStandaloneSetup64.exe`, ~90–100 MB) from a trusted archive source (such as Archive.org / FileHippo / MajorGeeks / Uptodown), **OR** use **Supermium** (`win64`) if you prefer a maintained Chromium fork for Windows 7.
- Place the `.exe` inside `KapdaGhar-Win7-Bundle/installers/`.

*(Optional — Custom App Icon)*
- If you want a custom KapdaGhar icon on the Desktop shortcut, convert `apps/desktop-ui/public/logo.svg` to a `.ico` file, name it **`kapdaghar.ico`**, and place it directly inside `KapdaGhar-Win7-Bundle/KapdaGhar/`.

---

## Step 3: Copy to a Normal Pendrive (NOT Bootable!)

1. Plug any regular pendrive (FAT32 / NTFS — **no formatting or bootable tool needed**).
2. Copy the entire **`KapdaGhar-Win7-Bundle`** folder onto the pendrive.
3. Safely eject the pendrive.

---

## Step 4: Install on the Windows 7 PC (No VS Code Needed!)

1. Plug the pendrive into the Windows 7 PC.
2. Open **Computer → Pendrive → `KapdaGhar-Win7-Bundle`**.
3. Copy the **`KapdaGhar`** folder directly to **`C:\KapdaGhar`**
   - *(So you have `C:\KapdaGhar\start-kapdaghar.bat`, `C:\KapdaGhar\server\`, `C:\KapdaGhar\frontend\`, `C:\KapdaGhar\data\`.)*
4. Install **Node.js** from `installers\node-v12.22.12-x64.msi`:
   - Double-click the `.msi` → Click **Next** → Accept license → Keep default path (`C:\Program Files\nodejs\`) → **Next → Next → Install → Finish**.
5. Install **Chrome 109** from `installers\ChromeStandaloneSetup64.exe`:
   - Double-click → Wait for installation to finish → Close Chrome.
6. Verify Node.js installed properly:
   - Press **`Win + R`** → type **`cmd`** → press **Enter**.
   - Run:
     ```cmd
     node -v
     npm -v
     ```
   - Expected output: `v12.22.12` and `6.14.16`.

---

## Step 5: Install Server Dependencies (One-Time, ~2 Minutes)

> **Why can't we just copy Linux `node_modules`?**
> `sqlite3` is a native binary compiled specifically for **Windows + Node 12**. You must install it once on Windows.

**Option A (Easiest — temporary phone hotspot / USB tethering for 2 minutes):**
1. Connect the Windows 7 PC briefly to your phone's hotspot / USB tethering.
2. Open **Command Prompt (`Win + R` → `cmd`)** and run:
   ```cmd
   cd /d C:\KapdaGhar\server
   npm install --production
   ```
3. Wait until it finishes without errors (you should see `C:\KapdaGhar\server\node_modules\sqlite3`).
4. **Disconnect internet.** From now on, KapdaGhar works **100% offline forever!**

**Option B (If the Windows 7 PC has zero internet ever):**
1. On *any other* Windows 64-bit PC with internet, temporarily install Node v12.22.12, copy `KapdaGhar\server` there, run `npm install --production`.
2. Copy the resulting `node_modules` folder onto your pendrive and paste it into `C:\KapdaGhar\server\node_modules` on the shop PC.

> **Troubleshooting `sqlite3` install:**
> If `npm install --production` fails trying to compile with Python/node-gyp (rare on Node 12 x64), first confirm you installed **`x64`** Node.js matching a **`64-bit`** OS, then run:
> ```cmd
> cd /d C:\KapdaGhar\server
> npm install sqlite3@5.0.2 --production
> ```
> (`sqlite3@5.0.2` has very reliable prebuilt Windows 7 x64 binaries for Node 12.)

---

## Step 6: Create the Desktop Icon & First Launch

1. Open **`C:\KapdaGhar`** in Windows Explorer.
2. Double-click **`create-desktop-shortcut.vbs`**.
   - A popup confirms: **"Desktop shortcuts created successfully!"**
   - You will now see **two icons** on your Desktop:
     - **KapdaGhar** (starts backend silently + opens the app)
     - **Stop KapdaGhar** (stops the background server if ever needed)
3. **Double-click `KapdaGhar`** on the Desktop!
   - If Windows Firewall asks for permission, click **Allow access** (or check only **Private networks**).
   - Within **1–2 seconds**, KapdaGhar opens in a clean desktop window with **no browser tabs or address bar**!
4. **Confirm fresh database was created:**
   - Open `C:\KapdaGhar\data\` — you should see **`kapdaghar.db`** (completely empty schema, ready for your shop's real data!).
   - Inside `C:\KapdaGhar\data\backups\`, an automatic daily backup `kapdaghar-YYYY-MM-DD.db` is created automatically on startup (keeps the last 30 days).

> **Note about database filename:** The file is named `kapdaghar.db` (matching the rest of the KapdaGhar codebase).

---

## Daily Usage

- **Open the app:** Double-click **KapdaGhar** on the Desktop.
  - If the server is already running in the background, it won't start a duplicate — it opens the window instantly.
- **Close the app:** Close the window normally. The lightweight server (~40 MB RAM) stays ready so reopening is instant.
- **Completely stop the server (e.g. before updates or backups):** Double-click **Stop KapdaGhar** on the Desktop.
- **Manual weekly backup to pendrive:**
  1. Double-click `C:\KapdaGhar\backup-db.bat`.
  2. Copy the latest file from `C:\KapdaGhar\data\backups\` onto your pendrive.

---

## Updating KapdaGhar Later (Without Losing Shop Data!)

1. Double-click **Stop KapdaGhar** on the Desktop.
2. Rebuild `KapdaGhar-Win7-Bundle` on your laptop and copy to pendrive.
3. On the Windows 7 PC, replace **only**:
   - `C:\KapdaGhar\frontend\`
   - `C:\KapdaGhar\server\src\`
4. **NEVER overwrite `C:\KapdaGhar\data\`** — all your sales, inventory, customers, and Udhari accounts live safely inside `C:\KapdaGhar\data\kapdaghar.db`!
5. Double-click **KapdaGhar** on the Desktop. Any new database tables are created automatically on startup.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Double-clicking `KapdaGhar` does nothing | Open `C:\KapdaGhar\data\server.log` in Notepad to see the exact error message. |
| "Node.js not found" | Re-run `node-v12.22.12-x64.msi` and restart the PC once so `PATH` updates. |
| Chrome opens a blank page or old tabs | Make sure Chrome 109 is installed and `C:\KapdaGhar\frontend\index.html` exists. |
| `SyntaxError` in `server.log` | Confirm `node -v` shows `v12.22.12` (or `v13.14.0`). |
| `Cannot find module 'express'` | You skipped Step 5 (`npm install --production` inside `C:\KapdaGhar\server`). |
| Antivirus warns about `.vbs` | Mark `C:\KapdaGhar` as an exception in your antivirus, OR point your Desktop shortcut directly to `C:\KapdaGhar\start-kapdaghar.bat` (just minimizes a CMD window). |
| App cannot connect to API / Port 5000 busy | Double-click **Stop KapdaGhar**, wait 2 seconds, then open **KapdaGhar** again. |

---

## Quick Performance Tips for 2 GB RAM Windows 7

1. **Switch to Windows Classic / Basic theme:** Right-click Desktop → Personalize → **Windows 7 Basic** (saves ~100–150 MB RAM over Aero!).
2. **Disable unnecessary startup programs:** `Win + R` → `msconfig` → **Startup** tab → uncheck unused apps (Skype, Adobe updater, etc.).
3. **Keep antivirus light:** Avoid heavy suites that scan every SQLite write; add `C:\KapdaGhar\data` to antivirus exclusions.
4. **Keep Chrome extensions empty:** The launcher already passes `--disable-extensions --disable-sync` so Chrome uses minimal RAM.
5. **Regular backups:** Because HDDs age, copy `C:\KapdaGhar\data\backups\` to a pendrive once every week.
