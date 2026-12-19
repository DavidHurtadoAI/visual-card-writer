import { parseCardDocument } from "./parser";
import type { CardDocument, CardNode } from "./types";

export type CardMode = "structure" | "writing";

export function initialCardMode(saved: unknown, hasPreferences: boolean): CardMode {
  if (saved === "structure" || saved === "writing") return saved;
  return hasPreferences ? "structure" : "writing";
}

/** Project only the visible card. Structural operations still need disjoint source ranges. */
export function cardForDisplay(
  source: string, document: CardDocument, card: CardNode, mode: CardMode, collapsed: boolean
): CardNode {
  if (mode !== "writing" || !collapsed || card.kind !== "heading" || !card.children.length) return card;
  const index = document.cards.indexOf(card);
  if (index < 0) return card;
  let end = source.length;
  for (let i = index + 1; i < document.cards.length; i++) {
    const next = document.cards[i];
    if (next.kind === "heading" && next.level <= card.level) {
      end = next.range.start;
      break;
    }
  }
  return { ...card, markdown: source.slice(card.range.start, end), range: { ...card.range, end } };
}

/** Keep the line break before the next heading outside the editable fragment. */
export function cardForEditing(card: CardNode, source: string): CardNode {
  if (card.kind !== "heading" || card.range.end === source.length) return card;
  const markdown = card.markdown.replace(/\r?\n$/, "");
  return { ...card, markdown, range: { ...card.range, end: card.range.start + markdown.length } };
}

/** Heading IDs are positional. Align the untouched suffix after an edit inside a folded card. */
export function remapFoldedEdit(before: CardDocument, after: CardDocument, edited: CardNode) {
  const oldHeadings = before.cards.filter(c => c.kind === "heading");
  const newHeadings = after.cards.filter(c => c.kind === "heading");
  const shift = newHeadings.length - oldHeadings.length;
  if (!shift) return null;
  const mapping = new Map<string, string>();
  const inside = new Set<string>();
  newHeadings.forEach((card, index) => {
    if (card.range.start > edited.range.start && card.range.start < edited.range.end) {
      if (card.children.length) inside.add(card.id);
      return;
    }
    const old = oldHeadings[card.range.start <= edited.range.start ? index : index - shift];
    if (!old) return;
    mapping.set(old.id, card.id);
    for (const id of old.children) {
      if (id.startsWith(old.id + "-line-")) mapping.set(id, card.id + id.slice(old.id.length));
    }
  });
  return { mapping, inside };
}

/** A visual projection only: whitespace and line endings stay in the source. */
export function parseTextBlockDocument(source: string, selectedHeadings?: ReadonlySet<string>, document = parseCardDocument(source)): CardDocument {
  if (document.structure === "slides") return document;
  const cards: CardNode[] = [];
  for (const heading of document.cards) {
    if (selectedHeadings && !selectedHeadings.has(heading.id)) {
      cards.push(heading);
      continue;
    }
    const parent: CardNode = {
      ...heading,
      markdown: source.slice(heading.range.start, heading.range.headingEnd),
      range: { ...heading.range, end: heading.range.headingEnd },
      children: []
    };
    cards.push(parent);
    let start = source.indexOf("\n", heading.range.headingEnd);
    let line = heading.range.line + 1;
    start = start === -1 ? heading.range.end : start + 1;
    let paragraphStart = start;
    let paragraphEnd = start;
    let paragraphLine = line;
    const flushParagraph = (): void => {
      const markdown = source.slice(paragraphStart, paragraphEnd);
      if (!markdown.trim()) return;
      const id = `${heading.id}-line-${paragraphLine - heading.range.line}`;
      parent.children.push(id);
      cards.push({
        id, kind: "paragraph", level: heading.level + 1, depth: heading.depth + 1,
        title: markdown.trim().split(/\r?\n/)[0].slice(0, 80), markdown,
        parentId: heading.id, children: [],
        range: { start: paragraphStart, headingEnd: paragraphStart, end: paragraphEnd, line: paragraphLine }
      });
    };
    while (start < heading.range.end) {
      const newline = source.indexOf("\n", start);
      const end = Math.min(newline === -1 ? source.length : newline, heading.range.end);
      const contentEnd = source[end - 1] === "\r" ? end - 1 : end;
      if (contentEnd === start) {
        flushParagraph();
        paragraphStart = end + 1;
        paragraphEnd = paragraphStart;
        paragraphLine = line + 1;
      } else {
        paragraphEnd = contentEnd;
      }
      start = end + 1;
      line += 1;
    }
    flushParagraph();
    parent.children.push(...heading.children);
  }
  return { ...document, cards };
}

/** Resolve local detail choices conservatively when an external edit shifts headings. */
export function resolveDetailedHeadings(anchors: readonly CardNode[], document: CardDocument): Set<string> {
  const ids = new Set<string>();
  for (const anchor of anchors) {
    const matches = document.cards.filter((card) => card.kind === "heading" && card.title === anchor.title && card.level === anchor.level);
    const match = matches.find((card) => card.range.start === anchor.range.start) ?? (matches.length === 1 ? matches[0] : undefined);
    if (match) ids.add(match.id);
  }
  return ids;
}

/** In Writing, even a single block can be shown separately from its heading. */
export function getExpandableHeadingIds(source: string, document = parseCardDocument(source)): Set<string> {
  const ids = new Set<string>();
  for (const card of document.cards) {
    if (card.kind === "heading" && source.slice(card.range.headingEnd, card.range.end).trim()) ids.add(card.id);
  }
  return ids;
}

/** Expanded sections reveal their own blocks; collapsed sections retain their full text. */
export function parseDisclosureDocument(source: string, collapsed: ReadonlySet<string>): CardDocument {
  const document = parseCardDocument(source);
  const selected = getExpandableHeadingIds(source, document);
  for (const id of collapsed) selected.delete(id);
  return parseTextBlockDocument(source, selected, document);
}
