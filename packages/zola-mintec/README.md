# Mintec by Leander Kohler

Firekylin port of [Mintec by Leander Kohler](https://github.com/Coffeeri/mintec-zola-theme/tree/e8a25bf01b26acea290ed0347c33253502887d93). A technical article with left author annotations, right section outline, and a quiet center.

Requires Firekylin 2.17.1+. Articles, pages, attachment pages, archives, category and tag directories, filtered listings, search, pagination, and comments use native Firekylin features. The theme uses site title, description and navigation by default.

Zola shortcodes, vendor assets, external comment providers and analytics integrations are not shipped. Native article/password/comment behavior takes precedence. See [NOTICE.md](NOTICE.md) and [VISUAL-COMPARISON.md](VISUAL-COMPARISON.md).

For an author-written annotation, use native HTML in the article body:
`<aside class="margin-note">A note for this passage.</aside>`. Desktop places it in the left margin; on smaller screens the note remains inline. The progressively enhanced article outline is generated from H2/H3 and does not require author configuration.
