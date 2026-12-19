# Visual Card Writer

## 0.4.0 · Obsidian's native editor, Structure and Writing

Write directly in a card with **Obsidian's native editor**. Use **Structure** to arrange the sections of your note, then switch to **Writing** to work on a whole chapter or a single paragraph. Both modes edit the same Markdown file.

### Write inside a card

Click the **pencil** or select a card and press **Enter**. Try typing `[[` to find another note, use your formatting shortcuts, or check off a task. With Live Preview enabled, you can also see tables, callouts and images as you write. Press **Esc** to return to the card.

<img src="./docs/native-editor.gif" width="640" alt="The pencil opens Obsidian's editor in The climb. The writer changes a phrase to bold text and checks off Record the waves.">

The native editor first shipped in 0.3.0. In 0.4.0, you choose how much of the note to edit by switching modes and folding or expanding a section. Your double-click preference stays the same.

> The native editor is experimental and enabled by default. It uses an internal component tested in Obsidian 1.16.1 on desktop. If initialization fails, the basic editor takes over. To use it by choice, turn off **Settings → Visual Card Writer → Use the Obsidian editor inside cards (experimental)** and reopen the card.

### Switch between Structure and Writing

Open a note with Markdown headings and use the selector in the toolbar.

- **Structure** keeps every heading visible. Each card contains its heading and its own text. Drag a heading to move the section with all its descendants.
- **Writing** lets you fold a section into one editable card, including its subheadings and their text. Click its arrow to give each paragraph and subheading a card of its own. Even a single paragraph can be edited separately from its heading.

<img src="./docs/structure-writing.gif" width="960" alt="The same note in Structure and Writing. Expanding The harbor splits its two paragraphs into two cards, then folding it brings them back together.">

In the example, look at **The harbor**. A completely empty line separates its two paragraphs. Consecutive lines stay together, so **The climb** keeps its checklist intact. See [Sections and text blocks](#sections-and-text-blocks) for lists, tables and other Markdown blocks.

Switching to Structure from a paragraph selects its heading. Returning to Writing restores your folds and reveals the selected heading. Each mode remembers its own branch dimming preference. The last 50 notes also remember their view locally in this vault.

A fresh installation starts in Writing. When upgrading with existing preferences and no saved mode, you start in Structure. Other notes open in the last mode you chose.

[Read the 0.4.0 release notes](https://github.com/DavidHurtadoAI/visual-card-writer/releases/tag/0.4.0) · [Install](#installation) · [Keyboard and mouse controls](#toolbar-and-navigation)

> Visual Card Writer is a desktop plugin for [Obsidian](https://obsidian.md) in early beta. Back up important notes before using it for critical writing.

## Features

- Keep navigation compact: the breadcrumb and view controls share one row, without repeating the document title above it.
- Navigate a Markdown outline as aligned cards in a horizontal or vertical tree, with subtle orthogonal connectors between parents and their visible children.
- Drag cards to reorder them, move complete branches, or change their depth. Visual Card Writer updates the underlying heading levels automatically.
- Treat an explicit MARP document (`marp: true`) as a flat sequence of draggable slide cards while leaving ordinary Markdown thematic breaks untouched.
- Keep the selected branch in focus by dimming unrelated cards. Each mode remembers its own focus preference.
- In Writing, expand or collapse individual branches, or reveal and fold the complete document from the toolbar.
- Reveal text blocks within a section with the same arrow, and drag blocks within or between sections.
- Create child and sibling cards without leaving the visual editor.
- Edit cards with Obsidian’s embedded editor or the optional basic editor.
- Optionally double-click a card to open its heading in Obsidian's standard editor, in a new tab or a pane to the right while keeping the card view open.
- Resize complete columns horizontally and individual cards vertically.
- Pan, scroll in both directions, and zoom without losing the current visual context, including while dragging a card.
- Preserve standard Markdown without proprietary comments or metadata.

## Document format

### Sections and text blocks

The section view suits a freer Markdown writing style and documents organized around many headings and subheadings. Each card keeps the content of a section together, including paragraphs, lists, and other Markdown blocks. Headings provide the main units for navigation and editing.

Expanding a section into text blocks can be useful for dense, narrative, or long documents where reviewing individual text blocks helps. **Only a completely empty source line separates text block cards.** Consecutive lines stay together, whether you write a whole paragraph on one line or wrap it manually across several lines. Automatic visual wrapping does not affect the cards. Headings still define the section boundaries. A line containing spaces or tabs is not completely empty and does not split a card.

The two levels of detail are complementary. Use normal cards to read the flow of a section, and text block cards to inspect its individual pieces. Document length alone does not determine which mode fits; the way you write the source matters too.

In Writing, use the arrow to separate the heading from its content. Collapse the section to gather its text and nested sections back into the heading card.

| Section content | What the arrow reveals |
| --- | --- |
| Heading alone | No arrow. |
| One paragraph, image, list or table | One child card with the entire block. |
| Three paragraphs separated by empty lines | Three child cards, one per paragraph. |
| Subheadings, with or without introductory text | One card per introductory block, followed by one per subheading. |

The expanded parent card shows only the heading. Each subheading manages its own content.

Spaces or tabs alone do not separate blocks. Expanding a section leaves its subheadings folded. The toolbar's **Expand all** and **Collapse all** apply the same behavior throughout the document.

After a 600 ms pause in typing, the arrow updates without rebuilding the active editor. The card structure updates when the edit finishes. Joining two paragraphs in an expanded section leaves one child card.

Fold state is saved locally per note. Changing the presentation does not rewrite the source. Headings and text blocks can be dragged while sections are expanded. To create new heading cards, collapse the text blocks or use the Markdown editor. MARP slide documents keep their usual card presentation.

### Lists, tables and callouts

Collapsed section cards keep bulleted and numbered lists together within their section, preserving the context needed to render nesting and numbering.

Expanded sections use the empty-line rule. A table, a nested or numbered list, or a callout stays in one card when its source lines are consecutive. An introductory sentence immediately followed by a list stays in that same card. Insert a completely empty line before the list or table if you want a separate card.

This is deliberately a simple separator rule, not detection of Markdown block types. A completely empty line inside a list, fenced code block, or other structure also splits it and may interrupt its rendering. A callout line containing `>` is not empty, so it stays with the callout. Group the section to view structures that contain completely empty internal lines as a whole. Source text, indentation, separators, and line endings are preserved.

For example, expanding this section produces three text block cards: the introduction, the complete list with its introductory sentence, and the complete callout:

```markdown
## Campaign
This is the introduction.
This manually wrapped line belongs to the same block.

Benefits:
- Clearer structure
  - Nested items stay with the list
- Easier editing

> [!note] Review
> Check the message before publishing.
>
> This line still belongs to the same callout block.
```

The same rule applies to numbered lists and tables: keep their source lines consecutive to display and move them together. A line containing only spaces or tabs does not count as a separator. Collapse the section if a structured element intentionally contains completely empty internal lines.

### Heading structure

The hierarchy comes exclusively from ATX headings:

```markdown
# Chapter

Introductory text.

## Scene

Scene content.

### Detail

Supporting detail.
```

Changing a heading level changes that card's position in the hierarchy. Content before the first heading remains outside the card tree.

The first heading can be any level from H1 to H6. Multiple top-level headings form a forest, including notes that start at H2 or H3. Opening a note never adds a synthetic heading or saves changes to its source. If no structural headings exist, the view explains how to add one in Markdown.

### Repair skipped heading levels

Skipped heading levels do not block the card editor. If an H3 follows an H1, for example, Visual Card Writer shows the H3 as a direct logical child and marks that card with an amber heading hint. The hint can move only that branch up to the expected level, insert the missing parent card, or leave the Markdown unchanged.

Collapse expanded text blocks first to access the heading-repair controls.

<img src="./skipped-heading-repair.png" width="900" alt="Visual Card Writer showing an H1-to-H3 heading jump and the local repair menu">

### MARP slide decks

When the YAML frontmatter explicitly sets `marp: true`, Visual Card Writer interprets each `---` slide separator as a card boundary:

```markdown
---
marp: true
---

# Opening

First slide content.

---

# Next idea

Second slide content.
```

Slides remain a flat sequence: drag them before or after one another to reorder the deck. They cannot be nested. Without `marp: true`, a thematic break stays inside the surrounding Markdown section and does not create a new card.

### Horizontal and vertical layouts

Horizontal layout remains the default and grows the hierarchy from left to right. Vertical layout transposes the same tree so hierarchy levels grow downward and sibling branches spread from left to right, which works better in portrait windows. Subtle right-angle connectors branch from each card to every visible direct child and rotate with the layout, making both reading direction and sibling relationships explicit without increasing the gaps. Both orientations use the same Markdown, cards, folding state, zoom, editing, and resize controls.

<img src="./vertical-card-layout.jpg" width="900" alt="Visual Card Writer showing the single Vertical orientation toggle and a Markdown hierarchy growing downward">

## Installation

### Community plugins

Visual Card Writer is listed in Obsidian's Community plugins directory. Open **Settings → Community plugins → Browse**, search for **Visual Card Writer**, and install it from there.

### Manual installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the matching GitHub release.
2. Create `<vault>/.obsidian/plugins/visual-card-writer/`.
3. Copy the three files into that directory.
4. Reload Obsidian and enable **Visual Card Writer** under **Settings → Community plugins**.

## Usage

Open a Markdown note, then click the **Visual Card Writer** icon in the left ribbon or run **Visual Card Writer: Open current note in card editor** from the command palette.

- Select a card to navigate its branch.
- In Structure, the arrow keys move directly between parents, children and adjacent cards. In Writing, the chevron expands or collapses a section.
- Click the pencil to edit inside a card. Double-click to use your configured editor (the embedded editor by default).
- Right-click a card and choose **Edit in the card** or **Open to the right**. Both actions work regardless of your double-click preference. Expandable sections in Writing also offer **Expand section** or **Collapse section**. Inside the editor, right-click still opens the text editing menu.
- Click an internal link to open the linked note, heading or attachment in a new tab with focus. To keep the cards and the linked file side by side, choose **Settings → Visual Card Writer → Open internal links → Open to the right**. This setting is independent of the card's double-click action.
- Click outside the card to save and leave editing.
- Use the `+` button to create a child card where the document structure allows it.
- Drag the right edge to resize every card at that hierarchy level.
- Drag the bottom edge to resize one card vertically.

### Double-click editing preferences

In **Settings → Visual Card Writer**, choose the **Card double-click action**:

- **Edit inside the card** (default): use the existing embedded editor.
- **Open in Obsidian editor**: open the note at the card's heading in Obsidian's standard editor, keeping the card view open.

For the Obsidian editor, choose **New tab** or **Open to the right** under **Obsidian editor location**. The latter keeps the cards and note visible side by side. The plugin reuses each destination while it still shows the same note. Navigation uses the heading's line, so repeated heading titles work too. For MARP cards, navigation goes to the start of the slide. The pencil button and keyboard editing shortcuts continue to use the embedded editor.

For a text block card, the standard editor opens at the block's first source line. The pencil edits the Markdown displayed in the card. In Writing, collapse a heading to edit the entire branch together, including nested sections. Finish embedded editing with **Escape**, **Ctrl/Cmd + Enter**, or a click outside the card. The layout updates after editing finishes.

<img src="./obsidian-editor-settings.png" width="618" alt="Visual Card Writer settings: Card double-click action set to Open in Obsidian editor and Obsidian editor location set to Open to the right">

To use this workflow, select **Open in Obsidian editor**, then **Open to the right**, and double-click any card. Your note opens in editing mode at that card's section without closing Visual Card Writer.

### Reorder cards and branches

Drag a card over another card and follow the highlighted drop indicator. The source card and its visible descendants stay dimmed in place while a compact floating preview follows the pointer, so both the moving branch and its origin remain clear:

- Drop **before** or **after** to reorder cards at that position.
- Drop on the **child** target to place the card under a new parent.
- Moving a heading card carries its complete descendant branch and rewrites the affected ATX heading levels so the Markdown remains consistent.
- Headings remain draggable when text blocks are expanded. Drop headings on other headings; their complete sections and nested content move together.
- Drag a text block before or after another block to reorder it, including across sections. Drop it anywhere on a heading card to append it to that section's direct content, before its subheadings. Blocks cannot contain other blocks or headings.
- Lists, tables and callouts move as complete text blocks, preserving their source content and indentation. Empty-line separators keep adjacent blocks distinct.
- MARP slides support before/after reordering only; slides always remain flat.
- Use the mouse wheel while dragging to reach off-screen targets. Hold `Shift` while using the wheel to move sideways.

In horizontal layout, use the upper or lower half of a text block as the before/after target. In vertical layout, use its left or right half. For heading-to-heading moves, follow the highlighted before/after/child indicator. Heading cards cannot be dropped on text block cards, and a heading cannot move into its own descendant branch. Dropping a block onto a heading appends it before any nested subheading, rather than at the end of the entire branch.

Moves update the original Markdown file. Moving a heading carries its complete content, including blocks hidden in collapsed branches. If one block remains in an expanded section, it keeps its own card.

### Toolbar and navigation

- Structure keeps every heading visible. In Writing, use a card's chevron to expand or collapse its children, or **Expand all** and **Collapse all** for the whole note.
- Use the orientation toggle to switch between **Horizontal** and **Vertical**. Its text and icon show the current orientation. Documents without a saved position start in Horizontal.
- Branch focus is enabled by default. In Structure, the selected card and its immediate children stay at full opacity, ancestors at 70% and other branches at 30%. Use the focus/eye toggle to show every card equally. The preference is shared across views of the same mode and persists after reloading Obsidian.
- Drag the background with the right mouse button to pan. Middle-drag or hold **Space** and left-drag to pan even over cards. Typing spaces inside the editor still works.
- Choose **Zoom to fit** or double-click the empty background to frame all visible cards without changing folds. A large document can fit below the normal 50% wheel limit.
- **Focus on branch** frames the selected card and its descendants. In Writing it expands that branch. Right-click a card to frame it directly.
- **Alt-click** a section arrow in Writing to expand or collapse the whole branch, including nested sections.
- **Ctrl/Cmd + F** finds matching cards in the Markdown, including folded text. Use **Enter** or **Shift + Enter** to cycle between results and **Escape** to close. The embedded editor keeps its own shortcuts.
- Right-click a heading or text block and choose **Copy link to section** to copy an Obsidian link to its heading.
- When you reopen a document, the view restores its mode, orientation, zoom, scroll position, selection and folds. The last 50 note paths and view positions are stored locally for this vault. These preferences never modify the note.
- Use the mouse wheel to scroll, or `Shift` + mouse wheel to scroll sideways.
- Hold `Ctrl`/`Cmd` and use the mouse wheel to zoom. Click the zoom percentage to reset it to 100%.

### Commands

- **Visual Card Writer: Open current note in card editor**
- **Visual Card Writer: Switch back to Markdown editor**
- **Visual Card Writer: Add child card**
- **Visual Card Writer: Add sibling card below**
- **Visual Card Writer: Toggle horizontal or vertical card layout**
- **Visual Card Writer: Toggle dimming of cards outside the selected branch**

## Current limitations

- Desktop only.
- Text blocks use completely empty lines as boundaries, including inside structured Markdown; use the collapsed section view for lists or code blocks with empty internal lines.
- New-heading and heading-repair controls require text block cards to be collapsed. Dragging existing headings and blocks works while they are expanded.
- The basic editor previews inline formatting. Images, embeds, callouts and complex widgets remain Markdown source in that editor.
- Skipped heading levels are inferred from the nearest preceding shallower heading and remain visible as local, repairable hints.
- The plugin is under active development and its interaction details may still change.

## Development

Requirements: Node.js 22.13 or later and pnpm 11.

```bash
pnpm install
pnpm run dev
```

Run the complete verification suite with:

```bash
pnpm run check
```

The production build writes an ignored `main.js` at the repository root. Automated releases attach `main.js`, `manifest.json`, and `styles.css` to a tag whose name exactly matches the manifest version, without a `v` prefix. Compiled plugin files belong in GitHub releases, not in the repository history.

## Privacy

Visual Card Writer processes notes locally inside Obsidian. It does not include analytics, advertising, accounts, or network services.

## Contributing

Bug reports and focused pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Development note

> Visual Card Writer was unapologetically vibe-coded: built iteratively with AI assistance, then tested and refined inside a real Obsidian vault.

## License

[MIT](LICENSE) © David Hurtado

### Delete and restore cards

Right-click a card and choose **Delete card**, use the matching command, or press **Ctrl/Cmd + Backspace** with the card focused outside its editor. A card with descendants offers **Delete branch** (with confirmation) or **Keep children**, which removes its own content and promotes descendants one heading level. Collapse expanded text blocks before deleting. Selection moves to the previous sibling, parent or another remaining root.

Use **Ctrl/Cmd + Z**, the toolbar undo button, or **Undo card deletion** outside the embedded editor to restore a deletion; **Ctrl/Cmd + Shift + Z** redoes it. Deletion history is bounded to the current view/session and refuses to overwrite subsequent edits, including edits received from another view. Inside the editor, normal text editing and undo keys keep their usual behavior. No global default hotkeys are registered.
