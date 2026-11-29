# SimplePod for Firekylin

Port of [Zola SimplePod](https://github.com/cbrake/simplepod/tree/00938334d13a0b7d9dd998c00af05f32440ac477), keeping its show header, dated episodes, browser-native audio player, audio download link and notes styling. Firekylin provides post editing, navigation, tags, native search and comments.

After installation, optionally set the show's introduction, logo and footer. To add an episode player, upload the audio in Firekylin’s media manager, then add one line in theme settings under 单集音频: `article-slug | /uploads/episode.ogg`. Use the article URL alias, not a full permalink. The regular published article works as show notes. An audio link is omitted when no source is configured. RSS is the normal Firekylin article feed, not an iTunes enclosure feed.

![Installed SimplePod homepage](screenshot.png)

See [NOTICE](NOTICE.md) and [LICENSE](LICENSE).
