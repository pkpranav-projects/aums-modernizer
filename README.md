<div align="center">
  <h1>AUMS Modernizer</h1>
  <p><b>A refreshed Amrita AUMS portal for Chrome and Firefox.</b></p>
  <p>Find your courses faster, download resources in batches, and filter marks in a full-width table.</p>
  <p>
    <a href="#chrome"><img alt="Chrome · Load unpacked" src="https://img.shields.io/badge/Chrome-Load%20unpacked-237C4A?style=for-the-badge&amp;logo=googlechrome&amp;logoColor=white"></a>
    <a href="#firefox"><img alt="Firefox · Temporary add-on" src="https://img.shields.io/badge/Firefox-Temporary%20add--on-B84917?style=for-the-badge&amp;logo=firefoxbrowser&amp;logoColor=white"></a>
    <a href="https://github.com/pkpranav-projects/aums-modernizer/releases/latest"><img alt="Latest release · v0.5.4" src="https://img.shields.io/badge/Release-v0.5.4-A61347?style=for-the-badge"></a>
    <a href="LICENSE"><img alt="License · MIT" src="https://img.shields.io/badge/License-MIT-604964?style=for-the-badge"></a>
  </p>
  <p><a href="https://github.com/pkpranav-projects/aums-modernizer/releases/latest"><b>Download the latest release</b></a> &nbsp;·&nbsp; <a href="#installation">Installation</a> &nbsp;·&nbsp; <a href="#what-you-can-do">Features</a></p>
</div>

## Preview

![AUMS dashboard with the collapsed sidebar, pinned course cards, search, and calendar](docs/screenshots/dashboard.jpg)

| Published marks | AUMS sign-in |
| --- | --- |
| [<img src="docs/screenshots/marks.jpg" alt="Marks results with assessment search, course filter, and CSV export" width="620">](docs/screenshots/marks.jpg) | [<img src="docs/screenshots/sign-in.jpg" alt="Amrita pink sign-in page with a white form and empty credentials" width="340">](docs/screenshots/sign-in.jpg) |
| Filter by assessment or course, then export the current view. | Use the familiar AUMS sign-in form with the refreshed theme. |

*The dashboard and sign-in are from AUMS. The welcome name is masked, and the marks preview uses sample results.*

## Installation

Open [GitHub Releases](https://github.com/pkpranav-projects/aums-modernizer/releases/latest) while signed in to an account with access to this repository. Under **Assets**, choose the ZIP for your browser.

### Chrome

1. Download [`AUMS_Modernizer_Chrome_v0.5.4.zip`](https://github.com/pkpranav-projects/aums-modernizer/releases/download/v0.5.4/AUMS_Modernizer_Chrome_v0.5.4.zip) and extract it to a folder you can keep.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Open or refresh [Coimbatore AUMS](https://aumscb.amrita.edu/aums/Jsp/Core_Common/index.jsp?task=off).

To update, replace the contents of the folder you loaded with the new extracted files, then click **Reload** on the extension card.

### Firefox

1. Download [`AUMS_Modernizer_Firefox_v0.5.4.zip`](https://github.com/pkpranav-projects/aums-modernizer/releases/download/v0.5.4/AUMS_Modernizer_Firefox_v0.5.4.zip). Keep it zipped.
2. In Firefox 121 or later, open `about:debugging#/runtime/this-firefox`.
3. Select **Load Temporary Add-on…** and choose the ZIP.
4. Open or refresh [Coimbatore AUMS](https://aumscb.amrita.edu/aums/Jsp/Core_Common/index.jsp?task=off).

The Firefox ZIP is unsigned. Load it again after restarting Firefox. Permanent installation in standard Firefox requires a signed add-on. See [Mozilla’s temporary installation guide](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/) and [signing guide](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).

## What you can do

| Feature | Where to use it |
| --- | --- |
| **Find a course** | Search Pinned courses by name or code. Click the Amrita logo to return to the dashboard. |
| **Make room for your work** | Expand or collapse the Main/LMS sidebar with its menu button. |
| **Download course materials** | Open **Resources**, search filenames, then choose **Download selected** or **Download all files**. |
| **Read and export results** | Open a supported marks, grades, or registration report. Search the results or download the current view as CSV. Published marks also has a course filter. |
| **Switch layouts** | Open **AUMS Modernizer** from your browser’s extension menu to toggle the redesign. |

**Download all files** covers downloadable files listed in the open folder, including rows hidden by the filename search. Open subfolders to download their contents. Bulk downloads use your signed-in session and your browser’s download settings.

## Scope and privacy

AUMS Modernizer targets `aumscb.amrita.edu`, including supported Coimbatore AUMS and Sakai pages. The university continues to handle authentication, forms, and student records. The extension stores your layout preference locally and uses the Downloads permission when you choose a bulk download action. The separate attendance portal and other campus deployments are outside this build’s scope.

## Credits

The project draws on [Amrita Attendance](https://github.com/ash0729/amrita-attendance) for portal integration and course catalog references. The LMS is based on the open-source [Sakai project](https://github.com/sakaiproject/sakai). The extension styles the pages Amrita serves to your browser. See the [MIT license](LICENSE).
