import { describe, expect, it, vi } from "vitest";
import type { CardDocument, CardNode } from "../src/types";
import { replaceCardFragment } from "../src/parser";
import { cardForDisplay, cardForEditing, initialCardMode, parseDisclosureDocument, remapFoldedEdit } from "../src/text-blocks";
import type { CardMode } from "../src/text-blocks";
import { VisualCardWriterView } from "../src/view";

vi.mock("obsidian", () => ({ TextFileView: class {} }));

const body = "# Root\nIntro\n\nSecond\n## Section\nFirst\n\nLast\n### Child\nDetail\n#### Deep\nFinal\n## Sibling\nAfter\n# Other\nEnd";
interface ModeView {
  parseDocument(source: string): CardDocument;
  visibleCards(): CardNode[];
  canExpandCard(card: CardNode): boolean;
  displayCard(node: CardNode): CardNode;
  setCardMode(mode: CardMode): Promise<void>;
  parsed: CardDocument;
  selectedCardId: string | null;
  focusDimmingEnabled: boolean;
}

function modeView(source: string, closed: Set<string>, mode: CardMode) {
  const view = Object.assign(Object.create(VisualCardWriterView.prototype) as ModeView, {
    data: source, cardMode: mode, collapsedCardIds: closed,
    modePreference: { remember: vi.fn() }, cancelCardTransition: vi.fn(), animateViewportToCard: vi.fn(),
    focusDimming: { get: (m: CardMode) => m === "structure" }, containerEl: { toggleClass: vi.fn() }
  });
  const renderView = vi.fn(() => { view.parsed = view.parseDocument(source); });
  view.parsed = view.parseDocument(source);
  return Object.assign(view, { renderView });
}

function visible(source: string, closed: Set<string>, mode: CardMode) {
  const view = modeView(source, closed, mode);
  const visibleIds = new Set(view.visibleCards().map(node => node.id));
  return view.parsed.cards.filter(node => visibleIds.has(node.id)).map(node => view.displayCard(node));
}

describe("writing and structure", () => {
  it("uses writing for a fresh vault and selects Structure for upgrades with saved preferences", () => {
    expect(initialCardMode(undefined, false)).toBe("writing");
    expect(initialCardMode(undefined, true)).toBe("structure");
    expect(initialCardMode("writing", true)).toBe("writing");
    expect(initialCardMode("structure", true)).toBe("structure");
  });

  it("keeps all text exactly once and in source order for every combination of folds", () => {
    for (let mask = 0; mask < 8; mask++) {
      const closed = new Set(["card-0", "card-1", "card-2"].filter((_, bit) => mask & (1 << bit)));
      const cards = visible("---\ntitle: test\n---\nPreface\n" + body, closed, "writing");
      expect(cards.flatMap(c => c.markdown.split("\n")).filter(Boolean)).toEqual(body.split("\n").filter(Boolean));
      for (let i = 1; i < cards.length; i++) expect(cards[i].range.start).toBeGreaterThanOrEqual(cards[i - 1].range.end);
    }
  });

  it("separates the heading from one or three paragraphs only in Writing", () => {
    const lines = ["First line", "Second line", "Third line"];
    const source = `## Wrapped\n\n${lines.join("\n")}\n\n## Separate\n\n${lines.join("\n\n")}`;
    const folded = visible(source, new Set(["card-0", "card-1"]), "writing");
    expect(folded).toHaveLength(2);
    expect(folded.map(card => card.markdown).join("")).toBe(source);
    const open = visible(source, new Set(), "writing");
    expect(open.map(card => card.markdown)).toEqual(["## Wrapped", lines.join("\n"), "## Separate", ...lines]);
    expect(open[1].parentId).toBe(open[0].id);
    expect(visible(source, new Set(), "structure")).toEqual(folded);
  });

  it("folds a nested branch without modifying its structural card or adjoining section", () => {
    const closed = new Set(["card-1"]);
    const doc = parseDisclosureDocument(body, closed);
    const section = doc.cards.find(c => c.id === "card-1")!;
    const projected = cardForDisplay(body, doc, section, "writing", true);
    expect(projected.markdown).toBe(body.slice(body.indexOf("## Section"), body.indexOf("## Sibling")));
    expect(cardForDisplay(body, doc, section, "structure", true)).toBe(section);
    expect(section.markdown).toBe("## Section\nFirst\n\nLast\n");
    expect(visible(body, closed, "structure").map(c => c.markdown).join("")).toBe(body);
  });

  it.each(["\n", "\r\n"])("edits a folded subtree and preserves the next heading boundary for %j", newline => {
    const source = body.split("\n").join(newline);
    const closed = new Set(["card-1"]);
    const card = visible(source, closed, "writing").find(c => c.id === "card-1")!;
    const edit = cardForEditing(card, source);
    expect(replaceCardFragment(source, edit, edit.markdown)).toEqual(source);
    const revised = replaceCardFragment(source, edit, edit.markdown.replace("Detail", "New") + newline + "### Added");
    expect(revised).toBe(source.replace("Detail", "New").replace("Final", "Final" + newline + "### Added"));
    expect(visible(revised, new Set(), "writing").map(c => c.title)).toContain("Added");
  });

  it.each([true, false])("preserves a folded sibling with a duplicate title after adding or removing headings (%s)", adding => {
    const short = "# Root\n## A\n### First\n## A\n### Last\n";
    const long = short.replace("### First", "### Added\n#### Deep\n### First");
    const [source, revised] = adding ? [short, long] : [long, short];
    const closed = new Set(["card-1", adding ? "card-3" : "card-5"]);
    const before = parseDisclosureDocument(source, closed);
    const after = parseDisclosureDocument(revised, closed);
    const edit = cardForEditing(visible(revised, closed, "writing")[1], revised);
    const result = remapFoldedEdit(before, after, edit)!;
    expect(result.mapping.get(adding ? "card-3" : "card-5")).toBe(adding ? "card-5" : "card-3");
    expect(result.mapping.get("card-1")).toBe("card-1");
    expect(result.inside.has("card-2")).toBe(adding);
  });

  it("respects fenced examples, skipped levels and multiple roots", () => {
    const source = "# A\n#### Child\n~~~md\n# Code\n~~~\n# B\n";
    expect(visible(source, new Set(["card-0"]), "writing").map(c => c.markdown)).toEqual(["# A\n#### Child\n~~~md\n# Code\n~~~\n", "# B\n"]);
  });

  it("leaves MARP slides unchanged", () => {
    const source = "---\nmarp: true\n---\n# A\n---\n# B\n";
    const closed = new Set(["card-0"]);
    expect(visible(source, closed, "writing")).toEqual(visible(source, closed, "structure"));
  });

  it("uses one permanent card per heading, even when Writing has folded everything", () => {
    const source = "# A\nIntro\n\n- One\n- Two\n\n![[photo.png]]\n## B\n\n| A |\n|---|\n| B |\n### C\n~~~md\n# example\n~~~\n";
    const view = modeView(source, new Set(["card-0", "card-1"]), "structure");
    const cards = view.visibleCards();
    expect(cards.map(c => c.title)).toEqual(["A", "B", "C"]);
    expect(cards.every(c => c.kind === "heading" && !view.canExpandCard(c))).toBe(true);
    expect(cards.map(c => view.displayCard(c).markdown).join("")).toBe(source);
    expect(cards[0].markdown).not.toContain("## B");
    expect(cards[0].children).toEqual(["card-1"]);
    const edit = cardForEditing(cards[0], source);
    expect(replaceCardFragment(source, edit, "# New")).toBe("# New\n" + source.slice(source.indexOf("## B")));
  });

  it("retains the parent heading when a Writing paragraph is selected", async () => {
    const view = modeView(body, new Set(["card-2"]), "writing");
    view.selectedCardId = view.parsed.cards.find(c => c.title === "Last")!.id;
    await view.setCardMode("structure");
    expect(view.selectedCardId).toBe("card-1");
    expect(view.visibleCards()).toHaveLength(6);
    expect(view.focusDimmingEnabled).toBe(true);
    await view.setCardMode("writing");
    expect(view.visibleCards().some(c => c.title === "Last")).toBe(true);
    expect(view.focusDimmingEnabled).toBe(false);
    expect([...view.collapsedCardIds]).toEqual(["card-2"]);
  });

  it("opens only the route to a selected heading on return to Writing", async () => {
    const view = modeView(body, new Set(["card-0", "card-1", "card-2"]), "structure");
    view.selectedCardId = "card-2";
    await view.setCardMode("writing");
    expect([...view.collapsedCardIds]).toEqual(["card-2"]);
    expect(view.visibleCards().some(c => c.id === "card-2")).toBe(true);
    expect(view.visibleCards().some(c => c.id === "card-3")).toBe(false);
  });

  it("switches the view without changing the note, selection or fold state", async () => {
    const view = modeView(body, new Set(["card-1"]), "structure");
    view.selectedCardId = "card-1";
    const remember = view.modePreference.remember;
    await view.setCardMode("writing");
    await view.setCardMode("writing");
    expect(remember).toHaveBeenCalledExactlyOnceWith("writing");
    expect(view.renderView).toHaveBeenCalledOnce();
    expect(view.data).toBe(body);
    expect(view.selectedCardId).toBe("card-1");
    expect([...view.collapsedCardIds]).toEqual(["card-1"]);
  });

  it("keeps a conflicted editor in its current mode", async () => {
    const view = Object.assign(Object.create(VisualCardWriterView.prototype) as { setCardMode(mode: CardMode): Promise<void> }, {
      cardMode: "writing", editor: {}, finishEditing: vi.fn(), renderView: vi.fn()
    });
    await view.setCardMode("structure");
    expect(view.cardMode).toBe("writing");
    expect(view.renderView).not.toHaveBeenCalled();
  });
});
