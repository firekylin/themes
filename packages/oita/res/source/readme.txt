
For the detailed theme documentation visit:
- https://www.elmastudio.de/en/themes/docs/ (English)
- https://www.elmastudio.de/wordpress-themes/doks/ (German)


Updates:
Install the Git Updater plugin (https://git-updater.com/) and WordPress will offer new versions of this theme as regular theme updates, straight from GitHub.

Oita Changelog:

Version 1.0.9 (09/09/2026)
---
- Fix: Sidebars and widgets are now registered on the widgets_init hook. WordPress 6.7 and newer no longer report that the theme loads its translations too early.
- Remove: The product key activation page (Settings > Oita Activation) and its update check against the closed Elmastudio shop. Updates come from GitHub via the Git Updater plugin, see above. This also removes a PHP 8 deprecation notice.

Version 1.0.8 (25/08/2026)
---
- Fix: PHP 8 compatibility. Theme options and widget settings no longer trigger warnings; attachment pages, related posts and comment display fixed where affected.

Version 1.0.7 (14/08/2020)
---
- Bugfix: Comments list visibility in WordPress 5.5.

Version 1.0.6 (28/12/2019)
---
- New: Auto update support

Version 1.0.5 - 26/12/2018
---
- New: Gutenberg editor support
- New: Support of WordPress GDPR options.
- Enhancement: Update of translations files.
- Bugfix: Update of functions.php for PHP 7.2 compatibility.

Version 1.0.4 - 17/03/2017
---
- New: Support for the One Click Demo Import plugin.
- Bugfix: Updated all links to https.

Version 1.0.3 - 11/05/2016
---
- Bugfix: Make theme WordPress 4.5 compatible (functions.php)
- Enhancement: Include Google fonts using https (functions.php)
- Enhancement: Support for WordPress title-tag (functions.php, header.php)
- Enhancement: Update of theme options page (inc/theme-options.php)
- New: Italian theme translation (languages folder)

Version 1.0.2 - 09/03/2014
---
- Bugfix: Updated jquery.fitvids.js in folder "js" to fix Chrome font bug

Version 1.0.1 (June 3rd 2013)
---
- Bugfix: Fixed some errors in the German theme translation (folder: languages)
- Bugfix: For the Oita Video Widget (style.css, 688)
- Bugfix: Changed lightgrey font color to a slightly darker grey color due to readability (#bbb to #aaa, style.css)
- Bugfix: Columns background color fix in off canvas layout (style.css)
- Bugfix: CSS styles for Jetpack Subscribe widget (style.css)
- Bugfix: Scroll to top of the page, if sidebar or menu is opened / closed (js/custom.js)
- New: Footer Nav and site credit text now always visible in footer (style.css, footer.php, new template file: colophon.php)
- New: Support for Disqus comment plugin (style.css)

Version 1.0 (March 11th 2013)
---
- Oita Theme release
