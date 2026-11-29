# Björk and Davis are distinct design ports

Björk's pinned upstream templates explicitly split visitors' columns by 23:77. The navigation rail remains beside the main region on wide displays. The introductory panel is tall, left aligned, and ends with an angled boundary; the native article feed follows it. Mobile turns the rail into visible ordinary navigation with no JavaScript requirement.

The older [Davis Firekylin port](https://github.com/firekylin/themes/pull/197) is based on the classic WordPress theme. Its local `layout.eta` has a simple page-wide masthead followed by a centered single content column, no persistent side rail, and no intro panel. The native implementations share no copied styling or templates. We attribute Björk's separate historical **Davis Blocks** scaffold in the notice and do not bundle it.
