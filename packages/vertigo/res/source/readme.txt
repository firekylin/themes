== Credit ==

Inspired by the work of [SAUL BASS](http://saulbass.tv), ART GOODMAN, and DAVE NAGATA. 
Hitchcock typeface by [MATT TERICH](http://typographica.org/001110.php).

== Copyright ==

Vertigo WordPress Theme, Copyright (C) 2026 Automattic, Inc.
Vertigo is distributed under the terms of the GNU GPL version 2 or later.
See LICENSE for the full license text.

== Changelog ==

= 1.50.6 =
* Update vertigo with some more recent theme standards

= 1.50.5 =
* vertigo: check return values

= 1.50.4 =
* Add Requires at least to all style.css files (#156730)

= 1.5.2 May 22 2015 =
* Removed deprecated functions
* Added Cufon support for Infinite Scroll
* Updated theme tags

= 1.5 May 22 2013 =
* New HiDPI screenshot
* Use get_posts() in content-gallery.php instead of get_children() to get image attachments
* Add forward compat with 3.6 and post formats functionality

= 1.4 =
* Reworked how the random post in the footer is generated: Use get_posts() instead of query_posts().
* Removed esc_html() from get_the_author() since it's not being used in an attribute.
* Replaced use of ->guid with wp_get_attachment_url().
* Fixed bug where the author name would not display in the author archive listings.
* Removed loading of $locale.php.
* Made sure attribute escaping occurs after printing.
* Fix to clear the footer sidebars area when using click-to-load with Infinite Scroll
* Sidebar-3 doesn't exist in this theme. Removed it from the sidebar logic.
* Fixed overly general .attachment img selectors.
* Updates for the "audio" post format:
 * Removed outdated swfobject code from js/audio-player.js.
 * Used core version of swfobject and list as a dependency of js/audio-player.js.
 * Moved enqueue of js/audio-player.js outside the "fonts" conditional. 
* Added styling for HTML5 email inputs.
* Showing a full screenshot to match the experience with all our other themes and meet the requirements for submission to WP.org
* Replaced esc_attr( printf() ) with sprintf to prevent potential xss and potential broken code. See #1171.

= 1.30 =
* Initial release