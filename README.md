# AUMS Modernizer for Chrome

A presentation layer for the Coimbatore AUMS portal. The interface uses the same course links, menu controls, semester selectors, resource forms and report tables as AUMS.

## Install from GitHub

Get the extension ZIP from the [latest GitHub release](https://github.com/pkpranav-projects/aums-modernizer/releases/latest).

## Install

1. Extract the ZIP to a permanent folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked**, then select the folder containing `manifest.json`.
4. Open or refresh [Coimbatore AUMS](https://aumscb.amrita.edu/aums/Jsp/Core_Common/index.jsp?task=off). Sign in through the university's usual page.

Open **AUMS Modernizer** from Chrome's Extensions menu to switch between the modern and original layouts. Chrome saves the preference on this device and applies it to supported tabs and frames. Leave the extracted folder in place while Chrome uses it.

## Where the redesign applies

| Page | Changes |
| --- | --- |
| AUMS shell and supported inner forms | Main/LMS tabs fitted to the collapsed and expanded sidebar, with expansion controlled by the toggle button |
| Sakai dashboard and course pages | Full-width course search and consistent course names, selected cards, tool menus and dropdowns |
| Embedded Sakai tools | Shared headings, breadcrumbs, action buttons, tables and banners across supported course tools and dashboard widgets |
| Sakai Resources | Filename search, selection checkboxes, Download selected, Download all files, and clearer links and table rows |
| Published marks, grades and registration report | Full-width results on supported reports, a pinned first column, assessment search, a marks course picker, and CSV export of the filtered rows and columns |

The course labels use the portal's title when available and the app's bundled curriculum lookup for exact, unambiguous codes. Unknown or ambiguous courses display their code. The course search filters the pinned shortcuts already rendered in the dashboard. The portal's full sites menu remains available.

On Resources, **Download all files** includes the available course files listed on the open page, even if the filename search has hidden some rows. Open another folder to download from that folder. Subfolders, external links, and inactive items keep their original controls. **Download selected** uses the files you check. Chrome saves each file using its normal download settings and keeps both copies if a filename already exists.

The extension runs on supported pages at `aumscb.amrita.edu`. Chrome stores a single layout preference. The Downloads permission lets the extension start browser downloads when you press one of the download buttons. Downloads use the existing course file links and signed-in session. Sign-in, forms, and student records stay under AUMS control. The separate university attendance portal and other campus deployments are outside this build's scope.

## Source

The portal structure, course-label pattern and course catalog come from [Amrita Attendance](https://github.com/ash0729/amrita-attendance). That repository contains the Android app, its integration, and test fixtures. The independent [Sakai project](https://github.com/sakaiproject/sakai) provides the open-source learning platform. The extension uses the HTML your browser receives from Amrita's live system. See LICENSE for the upstream MIT license.
