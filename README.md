<div align="center">
  <h1>AUMS Modernizer</h1>
  <p><b>A refreshed Amrita AUMS portal for Chrome and Firefox.</b></p>
  <p>Choose a light or dark theme, find courses faster, download resources in batches, and filter marks in a full-width table.</p>
  <p>
    <a href="#chrome"><img alt="Chrome · Load unpacked" src="https://img.shields.io/badge/Chrome-Load%20unpacked-237C4A?style=for-the-badge&amp;logo=googlechrome&amp;logoColor=white"></a>
    <a href="#firefox"><img alt="Firefox · Temporary add-on" src="https://img.shields.io/badge/Firefox-Temporary%20add--on-B84917?style=for-the-badge&amp;logo=firefoxbrowser&amp;logoColor=white"></a>
    <a href="https://github.com/pkpranav-projects/aums-modernizer/releases/latest"><img alt="Latest release" src="https://img.shields.io/badge/GitHub-Latest%20release-A61347?style=for-the-badge"></a>
    <a href="LICENSE"><img alt="License · MIT" src="https://img.shields.io/badge/License-MIT-604964?style=for-the-badge"></a>
  </p>
  <p><a href="https://github.com/pkpranav-projects/aums-modernizer/releases/latest"><b>Download the latest release</b></a> &nbsp;·&nbsp; <a href="#installation">Installation</a> &nbsp;·&nbsp; <a href="#what-you-can-do">Features</a></p>
</div>

## Preview

![AUMS dashboard showing pinned course cards in Forest Dark](docs/screenshots/dashboard.jpg)

| Published marks | AUMS sign-in |
| --- | --- |
| [<img src="docs/screenshots/marks.jpg" alt="Marks results in Ocean Dark with search, course filter, and CSV export" width="620">](docs/screenshots/marks.jpg) | [<img src="docs/screenshots/sign-in.jpg" alt="Sign-in in Amrita Light with empty form fields" width="340">](docs/screenshots/sign-in.jpg) |
| Filter by assessment or course, then export the current view. | Use the familiar AUMS sign-in form with the refreshed theme. |

*Previews use sample portal data.*

## Appearance

Open **AUMS Modernizer** from your browser toolbar. Choose **Amrita**, **Ocean**, **Forest**, or **Slate** and set the mode to **Light**, **Dark**, or **System**. New installs start in Light mode, and System follows your device setting. The selected palette also colors the animated sign-in background. The selection applies to open AUMS tabs and stays in your browser. Turn off **Modern layout** in the same popup to restore the original portal appearance.

## Installation

1. Sign in to GitHub with an account that has access to this repository.
2. Open the [latest release](https://github.com/pkpranav-projects/aums-modernizer/releases/latest), scroll to **Assets**, and expand it if it is collapsed.
3. Download the ZIP named **AUMS_Modernizer_Chrome** or **AUMS_Modernizer_Firefox** for your browser. GitHub's **Source code (zip)** is a snapshot of the repository. The browser ZIPs are the ready-to-load extension builds.

| Browser | What to do with the ZIP | Where to load it |
| --- | --- | --- |
| Chrome | Extract it | `chrome://extensions` → **Developer mode** → **Load unpacked** |
| Firefox 121+ | Keep it zipped | `about:debugging` → **This Firefox** → **Load Temporary Add-on…** |

### Chrome

1. Download the **AUMS_Modernizer_Chrome** ZIP from the [latest release](https://github.com/pkpranav-projects/aums-modernizer/releases/latest).
2. In Windows File Explorer, open **Downloads**, right-click the ZIP, and choose **Extract All…**. Pick a folder you can keep and select **Extract**.
3. In Chrome, type `chrome://extensions` in the address bar and press **Enter**. Turn on **Developer mode** in the upper-right corner.
4. Click **Load unpacked**. In the folder picker, select the extracted folder that contains `manifest.json` and click **Select Folder**. If the ZIP extracted into a nested folder, open it until you can locate `manifest.json`.
5. Check that **AUMS Modernizer** appears and is enabled on the Extensions page. Open or refresh [Coimbatore AUMS](https://aumscb.amrita.edu/aums/Jsp/Core_Common/index.jsp?task=off).

Keep the extracted folder in place while Chrome uses it. To update, replace its contents with the new Chrome ZIP's extracted files, click **Reload** on the extension card, and refresh AUMS.

### Firefox

1. Download the **AUMS_Modernizer_Firefox** ZIP from the [latest release](https://github.com/pkpranav-projects/aums-modernizer/releases/latest) and leave it zipped.
2. In Firefox 121 or later, type `about:debugging` in the address bar and press **Enter**. Click **This Firefox** in the sidebar.
3. Click **Load Temporary Add-on…**. Browse to **Downloads**, select the Firefox ZIP, and click **Open**.
4. Check that **AUMS Modernizer** appears under **Temporary Extensions**, then open or refresh [Coimbatore AUMS](https://aumscb.amrita.edu/aums/Jsp/Core_Common/index.jsp?task=off).

The Firefox ZIP is unsigned. Load it again after restarting Firefox. Permanent installation in standard Firefox requires a signed add-on. See [Mozilla’s temporary installation guide](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/) and [signing guide](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).

## What you can do

| Feature | Where to use it |
| --- | --- |
| **Find a course** | Search Pinned courses by name or code. Click the Amrita logo to return to the dashboard. |
| **Make room for your work** | Expand or collapse the Main/LMS sidebar with its menu button. |
| **Find course sections** | Open a course or its Resources page to see available section links. A nested page without a section menu links back to the course home when the course is identifiable. |
| **Download course materials** | Open **Resources**, search filenames, and use **Select shown** to select the matching files. Use **Clear selection** to start over or **Download all files** for the whole listing. |
| **Read and export results** | Open a supported marks, grades, or registration report. Search the results or download the current view as CSV. Published marks also has a course filter. |
| **Switch layouts** | Use the extension popup to change the theme, mode, or layout. |

**Download all files** covers downloadable files listed in the open folder, including rows hidden by the filename search. Open subfolders to download their contents. Bulk downloads use your signed-in session and your browser’s download settings.

## Scope and privacy

AUMS Modernizer targets `aumscb.amrita.edu`, including supported Coimbatore AUMS and Sakai pages. The university continues to handle authentication, forms, and student records. The extension stores appearance preferences locally and uses the Downloads permission when you choose a bulk download action. The separate attendance portal and other campus deployments are outside this build’s scope.

## Build from source

From the repository root, run `python tools/build-release.py --output dist` to create the Chrome and unsigned Firefox ZIPs.

## Credits

The project draws on [Amrita Attendance](https://github.com/ash0729/amrita-attendance) for portal integration and course catalog references. The LMS is based on the open-source [Sakai project](https://github.com/sakaiproject/sakai). The extension styles the pages Amrita serves to your browser. See the [MIT license](LICENSE).
