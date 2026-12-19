import { describe, expect, it, vi } from "vitest";
import type { App } from "obsidian";
import { branchIds, matchingCards, openPath, readPosition, writePosition } from "../src/card-tools";
import type { ViewPosition } from "../src/card-tools";
import { fitBounds, zoomFromWheel } from "../src/navigation";
import { parseTextBlockDocument } from "../src/text-blocks";

const cards = parseTextBlockDocument("# Root\n## A\nIntro\n### Nested\nLa cámara\n## B\nCámara 2").cards;
const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom }) as DOMRect;

describe("card navigation tools", () => {
  it("finds direct text under a folded heading without counting its parents", () => {
    expect(matchingCards(cards, " CÁMARA ").map(c => c.title)).toEqual(["La cámara", "Cámara 2"]);
    expect(matchingCards(cards, "   ")).toEqual([]);
    const closed = new Set(["card-0", "card-1", "card-2", "card-3"]);
    expect(openPath(cards, "card-2-line-1", closed)).toBe(true);
    expect([...closed]).toEqual(["card-3"]);
    expect(openPath(cards, "card-2-line-1", closed)).toBe(false);
  });

  it("includes the selected heading, all nested headings and paragraphs but no siblings", () => {
    expect([...branchIds(cards, "card-1")]).toEqual(["card-1", "card-1-line-1", "card-2", "card-2-line-1"]);
  });

  it("fits a tall document below 50% and zooms back smoothly", () => {
    const fit = fitBounds(900, 648, [rect(0, -100, 300, 10), rect(400, 2800, 800, 2900)], 1)!;
    expect(fit).toEqual({ zoom: 0.2, centerX: 400, centerY: 1400 });
    expect(zoomFromWheel(fit.zoom, -100)).toBeLessThan(0.3);
    expect(zoomFromWheel(fit.zoom, -100)).toBeGreaterThan(fit.zoom);
    expect(zoomFromWheel(fit.zoom, 100)).toBe(fit.zoom);
  });

  it("fits a horizontal branch at an existing zoom and skips invisible panes", () => {
    expect(fitBounds(648, 900, [rect(10, 0, 610, 30)], 1.5)?.zoom).toBe(1.5);
    expect(fitBounds(0, 0, [rect(0, 0, 10, 10)], 1)).toBeNull();
    expect(fitBounds(800, 600, [], 1)).toBeNull();
  });

  it("keeps local view state separate per path, replaces old values and ignores invalid entries", () => {
    let data: unknown = [null, { path: "A", zoom: -3 }];
    const app = {
      loadLocalStorage: () => data,
      saveLocalStorage: vi.fn((_key: string, value: unknown) => { data = value; })
    } as unknown as App;
    const p: ViewPosition = { path: "A", zoom: 0.17, left: 3, top: 20, selected: "card-2-line-1",
      collapsed: ["card-3"], mode: "writing", orientation: "vertical" };
    expect(readPosition(app, "A")).toBeUndefined();
    writePosition(app, p);
    writePosition(app, { ...p, path: "B" });
    writePosition(app, { ...p, zoom: 1.3 });
    expect(data).toHaveLength(2);
    expect(readPosition(app, "B")).toEqual({ ...p, path: "B" });
    expect(readPosition(app, "A")?.zoom).toBe(1.3);
  });
});
