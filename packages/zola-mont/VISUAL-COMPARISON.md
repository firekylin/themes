# Mont by Kyohei Uto source comparison

At upstream `957fe30191c8471f37d0c0dc605da0727a6fb7c8`, Mont’s index renders a continuous short reading experience with centered date/title prefixes, arrow separators and an explicit permalink action after each body. The native version preserves this using excerpts from the already-fetched archive instead of eager whole-article loads.

The installed ZIP smoke test exercises Eleven Firekylin routes including archive, search, tags, categories, attachments and pages. Desktop/mobile screenshots come from the disposable local fixture, not upstream demo pictures. Full text remains on the native detail route. The index never refetches the N article bodies, unlike upstream’s static assembly. No MathJax CDN, source code runtime dependencies, fake posts, demo fonts or icons.
