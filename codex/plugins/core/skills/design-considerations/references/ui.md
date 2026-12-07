# UI

For a new or changed screen, page, component or flow. The design step itself is the "UI work starts
with a design" rule; the look and behaviour of a built screen are judged by the `review-ux` skill.
These are the questions to settle before either.

- **What does it show with nothing, with one, and with thousands?** The empty state, the normal
  one, and the list long enough to need paging, search or virtualising.
- **What does the person see while it loads, and when it fails?** A loading state that doesn't jump
  the layout, an error they can act on, and what a retry does.
- **Can it be used with a keyboard and read by a screen reader?** Focus order, labels, and contrast,
  decided with the layout and not after.
- **What does it do at a narrow width?** The smallest screen it has to work on.
- **What can the person do that they shouldn't be able to?** Actions hidden or disabled by
  permission are also refused by the server (see the auth list).
- **Does it use the words the rest of the product uses?** Labels match the glossary and the screens
  either side of it.
- **What does a slow or double click do?** Submitting twice, navigating away mid-save, and coming
  back with stale data on screen.
