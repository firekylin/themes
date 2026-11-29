# Lightbi source comparison

At upstream `eb0642601a4b03b077e997795e2adc8301975a90`, Lightbi’s upstream image-less card branch has 3/2-column previews, serif headings, shaded rounded cards, muted dates, and a centered profile. The port implements that actual branch with native CSS grid (3/2/1 responsive columns), retains original appearance variables and safe card styles, and uses native Firekylin summaries.

The installed ZIP smoke test exercises Eleven Firekylin routes including archive, search, tags, categories, attachments and pages. Desktop/mobile screenshots come from the disposable local fixture, not upstream demo pictures. External Bootstrap/Bootstrap Icons, design-specific portfolio/notes collections, multilingual navigation, remote image presets and shortcode-only features are omitted.
