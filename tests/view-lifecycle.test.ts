import { describe, expect, it, vi } from "vitest";
import { VisualCardWriterView } from "../src/view";
import { parseCardDocument } from "../src/parser";

vi.mock("obsidian", () => ({ TextFileView: class {} }));

function harness(data: string | null) {
  const view = Object.assign(Object.create(VisualCardWriterView.prototype) as {
    data: string | null;
    onOpen(): Promise<void>;
    renderView(): Promise<void>;
  }, {
    data,
    containerEl: { addClass: vi.fn() },
    contentEl: {},
    focusDimming: { get: () => false },
    applyLayoutOrientationClass: vi.fn(),
    setFocusDimmingEnabled: vi.fn(),
    registerDomEvent: vi.fn(),
    addAction: vi.fn()
  });
  const render = vi.fn(async () => {
    // Obsidian calls onOpen before loading text; the parser only accepts text.
    parseCardDocument(view.data as string);
  });
  view.renderView = render;
  return { view, render };
}

describe("native file view lifecycle", () => {
  it("preserves the last visible offsets when Obsidian detaches a view before saving it", () => {
    const viewport = { isConnected: true, clientWidth: 800, clientHeight: 450, scrollTop: 1820, scrollLeft: 211 };
    const saveLocalStorage = vi.fn();
    const view = Object.assign(Object.create(VisualCardWriterView.prototype) as {
      rememberScroll(element: typeof viewport): void;
      savePosition(): void;
    }, {
      contentEl: { querySelector: () => viewport }, app: { loadLocalStorage: () => [], saveLocalStorage },
      positionPath: "Notes/A.md", parsed: parseCardDocument("# Title"), collapsedCardIds: new Set<string>(),
      zoomLevel: 1.31, selectedCardId: "card-0", cardMode: "writing", layoutOrientation: "horizontal"
    });
    view.rememberScroll(viewport);
    Object.assign(viewport, { isConnected: false, clientWidth: 0, scrollTop: 0, scrollLeft: 0 });
    view.savePosition();
    expect(saveLocalStorage).toHaveBeenCalledWith(expect.any(String), [
      expect.objectContaining({ path: "Notes/A.md", top: 1820, left: 211 })
    ]);
  });

  it("opens before Obsidian has supplied text without parsing or replacing the unloaded buffer", async () => {
    const { view, render } = harness(null);
    await expect(view.onOpen()).resolves.toBeUndefined();
    expect(view.data).toBeNull();
    expect(render).not.toHaveBeenCalled();
  });

  it.each(["", "# Root\n\n## Card\nExisting text\n"])("renders already-loaded text without modifying it (%j)", async (source) => {
    const { view, render } = harness(source);
    await expect(view.onOpen()).resolves.toBeUndefined();
    expect(render).toHaveBeenCalledOnce();
    expect(view.data).toBe(source);
  });
});
