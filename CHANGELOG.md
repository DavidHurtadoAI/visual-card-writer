# Changelog

All notable changes to Visual Card Writer will be documented here.

## 0.4.0

- Use Obsidian's native editor, introduced in 0.3.0, at the scale you choose. Edit an entire folded section including nested headings in Writing, or expand it to edit just its heading or an individual text block. The experimental editor remains on by default with a basic fallback.
- Switch between two views of the same Markdown note. Structure keeps one card per heading and the whole tree visible. Writing gathers folded sections into readable, editable cards. Switching back restores folds and reveals the selected heading.
- Start in Writing on a fresh install or Structure when upgrading with previous preferences and no saved mode. Toggle branch dimming independently in each mode. In Structure the selected heading and immediate children stay at full opacity, ancestors at 70% and other cards at 30%.
- Separate even a single block from its heading in Writing. Only completely empty lines split text blocks. Consecutive lines stay together, including lists, tables and callouts. Alt-click an arrow to expand or collapse a whole branch.
- Right-click to edit inside a card, open its source to the right, copy a link to the section, focus on a branch or expand and collapse it in Writing. Double-click preferences are unchanged.
- Open internal links to notes, headings and attachments in a focused new tab by default or choose **Open to the right** under **Open internal links**.
- Find matching cards, including text inside folded sections, with Ctrl/Cmd+F outside the editor. Cycle with Enter and Shift+Enter.
- Frame all visible cards with **Zoom to fit** or a double-click on the background. **Focus on branch** frames a subtree and expands it in Writing.
- Pan by dragging the background with the right mouse button. Middle-drag and Space+left-drag also work over cards. Show the grabbing hand only during panning.
- Remember each note's mode, orientation, zoom, scroll position, selection and folds locally for the 50 most recent paths in the vault.
- Reduce flicker when folding by keeping the canvas visible, reusing unchanged cards and preparing changed content before it appears.

## 0.3.0

- Write directly in a card with Obsidian’s editor. Click the pencil or press Enter to use link suggestions, formatting shortcuts and Live Preview for tables, images, tasks and callouts.
- Keep your existing double-click behavior and save edits to the selected fragment of the same Markdown note.
- Highlight the card you are editing, including when you start from its pencil button.
- The new editor is experimental and enabled by default. It uses an internal Obsidian component tested on desktop 1.16.1. If initialization fails, the basic editor takes over. You can also switch it off under Settings → Visual Card Writer.

## 0.2.2

- Keep arrow keys, Enter and editing shortcuts inside the embedded editor instead of triggering card navigation or creation.
- Wait for Obsidian's file buffer before rendering; opening a note no longer parses or replaces unloaded text.
- Accept notes beginning at any heading level H1-H6 and multiple root trees without inserting or saving a synthetic H1.
- Add card deletion through the context menu, command palette or Ctrl/Cmd+Backspace on a focused card outside its editor. Branches offer confirmed deletion or keeping/promoting their children.
- Preserve frontmatter and prologue, select a surviving card, and provide undo/redo with an accessible toolbar undo even after deleting the last card.
- Refuse stale confirmations and undo that would overwrite subsequent edits or another view's changes. Collapse expanded text blocks before deleting.

Validated with lint, 132 unit tests, type checking/build, 42 real Obsidian hierarchy/deletion/concurrency checks, 689 keyboard/lifecycle/synchronization assertions and 98 assertions in a real floating window.

## 0.2.1

- Remove the duplicate document title from the card view toolbar.
- Place the breadcrumb and view controls in one compact row, leaving more vertical space for cards.

## 0.2.0

- Add text block cards separated by completely empty source lines. Consecutive lines, including lists, tables and callouts, remain together.
- Unify section and block disclosure in one arrow: reveal subheadings and two or more direct text blocks, or collapse back to the complete section card. Keep zero or one block inline.
- Make card-body clicks select without expanding. Keep directional keyboard navigation and expand/collapse-all actions consistent with the unified arrow.
- Update arrow availability after a 600 ms editing pause without rebuilding the active editor; recalculate block structure when editing finishes.
- Restore heading drag and drop with blocks expanded, and add block reordering and transfer between sections while preserving block contents and indentation.
- Fix repeated expand/collapse rendering and preserve list/callout content during real drag-and-drop operations.
- Document the new behavior, source-format examples, editing controls, drop targets and current limits in the README.

## 0.1.13

- Add settings to choose whether double-clicking a card uses the embedded editor or Obsidian's standard Markdown editor.
- Open the standard editor in a new tab or to the right while keeping Visual Card Writer open, and reuse that editor for subsequent cards.
- Navigate to the exact source line, including repeated heading titles and MARP slide starts.
- Document the workflow with a screenshot of the settings in Obsidian.

## 0.1.12

- Give Visual Card Writer a distinct gallery-style icon in the left ribbon and view tab instead of reusing Canvas's dashboard icon.

## 0.1.11

- Add a Visual Card Writer icon to Obsidian's left ribbon for opening the current Markdown note directly in the card editor.
- Add the official Obsidian plugin linter to the local and continuous-integration validation pipeline.

## 0.1.10

- Replace the drag preview's temporary static visibility assignment with a CSS state class, satisfying the Obsidian Community `obsidianmd/no-static-styles-assignment` check without changing the visual behavior.

## 0.1.9

- Add clearer drag-and-drop feedback: the source branch stays visibly dimmed while a compact floating preview follows the pointer and identifies whether a card, branch, or slide is moving.
- Keep the preview inside the viewport and prevent it from animating in from off-screen when dragging starts.
- Fix newly revealed cards retaining a stale dimmed opacity after selection, including cards in the final branch.

## 0.1.8

- Add smooth drag-and-drop card reordering, including moving branches across heading levels and orientation-aware drop targets.
- Add MARP slide mode when frontmatter explicitly sets `marp: true`; ordinary thematic breaks remain ordinary Markdown.
- Add expand/collapse-all controls, smoother rendering, preserved scroll state, and mouse-wheel navigation during drag.
- Restore branch-focus dimming with a global toolbar toggle that updates every open card view and persists across reloads.

## 0.1.7

- Add a single **Horizontal / Vertical** orientation toggle that shows the current mode with both text and icon. Every newly opened card editor starts in Horizontal; vertical makes hierarchy levels grow downward and arranges sibling branches from left to right.
- Rotate spatial keyboard navigation with the selected orientation while preserving the existing shortcuts and behavior in horizontal mode.
- Draw subtle, non-spacing right-angle connectors from each card to all its visible direct children; the arrows point right in horizontal mode and down in vertical mode.
- Keep editing, resizing, branch collapse, panning, zoom, animated selection, and standard Markdown shared between both layouts.

## 0.1.6

- Keep the card editor available when Markdown skips a heading level. Affected cards now appear at their inferred logical depth with an amber hint instead of blocking the complete view.
- Let the heading hint promote only the affected branch, insert the missing parent card, open the Markdown editor, or keep the original structure unchanged.

## 0.1.5

- Reveal a card's children as soon as it is selected, at every heading level, without moving the selection to them. Opening a note now shows the first H1 selected with its children already visible, instead of a single collapsed card.

## 0.1.4

- Make the text selection visible again while editing a card. The active-line highlight used an opaque background, which covered CodeMirror's selection layer, so double-clicking a word left it looking unselected while every other occurrence of that word lit up as a match.
- Stop clicks inside an open card editor from being treated as card clicks. They moved keyboard focus from the editor to the card and replayed the viewport animation on every click.

## 0.1.3

- When a note has no H1 (no headings at all, or the topmost headings start below H1), automatically insert an `# <file name>` heading so the note has a valid card root instead of blocking the card editor.

## 0.1.2

- Preserve the user's card-view leaf placement when the plugin unloads or reloads.
- Remove a partially supported CSS decoration property flagged by the Obsidian review.

## 0.1.1

- Prepared the plugin for Obsidian Community directory review.
- Removed compiled output from repository tracking and minified production builds.
- Replaced hardcoded dynamic layout styles with scoped CSS custom properties.
- Removed remaining prototype terminology and strengthened release validation.

## 0.1.0

- Initial public beta.
- Card hierarchy derived from standard ATX Markdown headings.
- Collapsible branches with animated layout transitions.
- Embedded CodeMirror 6 editing with essential Live Preview.
- Child and sibling card creation.
- Column and card resizing, panning, and zooming.
