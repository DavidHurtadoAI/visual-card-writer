import { afterEach, describe, expect, it, vi } from "vitest";
import { parseCardDocument } from "../src/parser";
import { VisualCardWriterView } from "../src/view";
import type { CardNode } from "../src/types";

const actions = new Map<string, () => void>();
vi.mock("obsidian", () => ({
  TextFileView: class {},
  Menu: class {
    addItem(build: (item: unknown) => void) {
      let label = "";
      const item = {
        setTitle(title: string) { label = title; return this; },
        setIcon() { return this; },
        setWarning() { return this; },
        onClick(callback: () => void) { actions.set(label, callback); }
      };
      build(item);
    }
    addSeparator() {}
    showAtMouseEvent() {}
  }
}));

function harness() {
  return Object.assign(Object.create(VisualCardWriterView.prototype) as {
    showCardMenu(event: MouseEvent, card: CardNode): void;
    onCardClick(event: MouseEvent, cardId: string): Promise<void>;
    configureViewport(viewport: HTMLElement): void;
  }, {
    cardMode: "writing", collapsedCardIds: new Set(["card-0"]),
    isInsideActiveEditor: vi.fn(() => false), cancelViewportScrollAnimation: vi.fn(),
    startEditing: vi.fn(), openMarkdownForCard: vi.fn(), toggleCardCollapsed: vi.fn(),
    fitCards: vi.fn(), copySectionLink: vi.fn(), spaceHeld: false,
    deleteSelectedCard: vi.fn(), selectedCardId: "card-1"
  });
}

afterEach(() => {
  actions.clear();
  vi.unstubAllGlobals();
});

describe("rendered card links", () => {
  function linkView(location = "tab") {
    const workspace = { getActiveViewOfType: vi.fn(), setActiveLeaf: vi.fn(), openLinkText: vi.fn() };
    const view = Object.assign(harness(), {
      app: { workspace }, file: { path: "Draft/Note.md" }, leaf: {},
      getEditingPreferences: () => ({ action: "embedded", location: "right", linkLocation: location }),
      selectCard: vi.fn()
    });
    workspace.getActiveViewOfType.mockReturnValue(view);
    return { view, workspace };
  }

  function click(href: string | null, kind = "internal-link", detail = 1) {
    const anchor = href && {
      dataset: { href }, classList: { contains: (name: string) => name === kind }
    };
    const preventDefault = vi.fn();
    const event = {
      target: { closest: () => anchor }, detail, preventDefault, stopPropagation: vi.fn()
    } as unknown as MouseEvent;
    return { event, preventDefault };
  }

  it.each([
    ["tab", "tab", "Slides/Chart 1.png"],
    ["tab", "tab", "#5. Tables"],
    ["right", "split", "Other note#^paragraph"]
  ])("opens a link in %s relative to the source note (%s, %s)", async (location, destination, href) => {
    const { view, workspace } = linkView(location);
    const { event, preventDefault } = click(href);
    await view.onCardClick(event, "card-0");
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(workspace.openLinkText).toHaveBeenCalledWith(href, view.file.path, destination, { active: true });
    expect(view.selectCard).not.toHaveBeenCalled();
  });

  it("uses the source pane and ignores the second click of a double-click", async () => {
    const { view, workspace } = linkView("right");
    workspace.getActiveViewOfType.mockReturnValue(null);
    await view.onCardClick(click("Chart.png").event, "card-0");
    await view.onCardClick(click("Chart.png", "internal-link", 2).event, "card-0");
    expect(workspace.setActiveLeaf).toHaveBeenCalledWith(view.leaf, { focus: false });
    expect(workspace.openLinkText).toHaveBeenCalledOnce();
  });

  it.each(["external-link", "tag"])("leaves %s anchors to their native handlers", async kind => {
    const { view, workspace } = linkView();
    const { event, preventDefault } = click("https://obsidian.md", kind);
    await view.onCardClick(event, "card-0");
    expect(preventDefault).not.toHaveBeenCalled();
    expect(workspace.openLinkText).not.toHaveBeenCalled();
    expect(view.selectCard).not.toHaveBeenCalled();
  });

  it("selects normal content and leaves the active editor in charge of its links", async () => {
    const { view, workspace } = linkView();
    await view.onCardClick(click(null).event, "card-0");
    expect(view.selectCard).toHaveBeenCalledWith("card-0");
    view.isInsideActiveEditor.mockReturnValue(true);
    const { event, preventDefault } = click("Other note");
    await view.onCardClick(event, "card-0");
    expect(view.selectCard).toHaveBeenCalledOnce();
    expect(workspace.openLinkText).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe("card menu", () => {
  const [parent, leaf] = parseCardDocument("# Root\n## Child").cards;
  const context = (preventDefault = vi.fn()) => ({ preventDefault, stopPropagation: vi.fn() }) as unknown as MouseEvent;

  it("targets the clicked card independently of the selection or double-click action", () => {
    const view = harness();
    view.showCardMenu(context(), parent);
    expect([...actions.keys()]).toEqual(["Edit in the card", "Open to the right", "Copy link to section", "Focus on branch", "Expand section", "Delete card…"]);
    for (const action of actions.values()) action();
    expect(view.startEditing).toHaveBeenCalledWith(parent.id);
    expect(view.openMarkdownForCard).toHaveBeenCalledWith(parent.id, "right");
    expect(view.copySectionLink).toHaveBeenCalledWith(parent);
    expect(view.fitCards).toHaveBeenCalledWith(parent.id);
    expect(view.toggleCardCollapsed).toHaveBeenCalledWith(parent.id);
    expect(view.deleteSelectedCard).toHaveBeenCalledWith(parent.id);
  });

  it("offers collapse for open Writing sections only", () => {
    const view = harness();
    view.collapsedCardIds.clear();
    view.showCardMenu(context(), parent);
    expect(actions.has("Collapse section")).toBe(true);
    actions.clear();
    view.showCardMenu(context(), leaf);
    expect(actions.has("Collapse section")).toBe(false);
    view.cardMode = "structure";
    view.showCardMenu(context(), parent);
    expect(actions.has("Expand section")).toBe(false);
    expect(actions.has("Collapse section")).toBe(false);
  });

  it("preserves the editing menu inside the active editor", () => {
    const view = harness();
    view.isInsideActiveEditor.mockReturnValue(true);
    const preventDefault = vi.fn();
    view.showCardMenu(context(preventDefault), parent);
    expect(preventDefault).not.toHaveBeenCalled();
    expect(actions.size).toBe(0);
  });
});

function canvas() {
  const listeners = new Map<string, (event: PointerEvent) => void>();
  const viewport = {
    scrollLeft: 80, scrollTop: 140,
    addEventListener: (key: string, handler: (event: PointerEvent) => void) => listeners.set(key, handler),
    addClass: vi.fn(), removeClass: vi.fn(), setPointerCapture: vi.fn(),
    hasPointerCapture: () => true, releasePointerCapture: vi.fn()
  };
  vi.stubGlobal("window", { requestAnimationFrame: () => 1, cancelAnimationFrame: vi.fn() });
  const view = harness();
  view.configureViewport(viewport as unknown as HTMLElement);
  const fire = (type: string, button: number, overCard = false) => {
    const event = {
      target: { closest: () => overCard ? {} : null }, pointerId: 7, button,
      clientX: type === "pointermove" ? 15 : 0, clientY: type === "pointermove" ? -20 : 0,
      preventDefault: vi.fn(), stopPropagation: vi.fn()
    };
    listeners.get(type)!(event as unknown as PointerEvent);
    return event;
  };
  return { view, viewport, fire };
}

describe("canvas panning", () => {
  it("uses space and the left button over a card without selecting or dragging it", () => {
    const { view, fire, viewport } = canvas();
    view.spaceHeld = true;
    expect(fire("pointerdown", 0, true).stopPropagation).toHaveBeenCalled();
    fire("pointermove", -1, true);
    fire("pointerup", 0, true);
    expect([viewport.scrollLeft, viewport.scrollTop]).toEqual([65, 160]);
    expect(fire("click", 0, true).stopPropagation).toHaveBeenCalled();
    view.spaceHeld = false;
    expect(fire("pointerdown", 0, true).preventDefault).not.toHaveBeenCalled();
  });
  it.each([1, 2])("pans both axes with button %i and releases the pointer", button => {
    const { viewport, fire } = canvas();
    fire("pointerdown", button);
    fire("pointermove", -1, true);
    fire("pointerup", button, true);
    expect([viewport.scrollLeft, viewport.scrollTop]).toEqual([65, 160]);
    expect(viewport.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(viewport.removeClass).toHaveBeenCalledWith("is-panning");
  });

  it("suppresses the menu when a right pan ends over a card, then allows a fresh right-click", () => {
    const { viewport, fire } = canvas();
    fire("pointerdown", 2);
    fire("pointermove", -1, true);
    fire("pointerup", 2, true);
    expect(fire("contextmenu", 2, true).preventDefault).toHaveBeenCalled();
    expect(fire("pointerdown", 2, true).preventDefault).not.toHaveBeenCalled();
    expect(fire("contextmenu", 2, true).preventDefault).not.toHaveBeenCalled();
    expect(viewport.setPointerCapture).toHaveBeenCalledTimes(1);
  });
});
