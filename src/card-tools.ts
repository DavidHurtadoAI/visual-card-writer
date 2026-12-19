import type { App } from "obsidian";
import type { CardNode, LayoutOrientation } from "./types";
import type { CardMode } from "./text-blocks";
import { MAX_ZOOM } from "./navigation";

/** Source order puts every parent before its descendants. */
export function branchIds(cards: CardNode[], root: string): Set<string> {
  const ids = new Set([root]);
  for (const card of cards) {
    if (card.parentId && ids.has(card.parentId)) ids.add(card.id);
  }
  return ids;
}

export function matchingCards(cards: CardNode[], query: string): CardNode[] {
  const term = query.trim().toLowerCase();
  return term ? cards.filter(card => card.markdown.toLowerCase().includes(term)) : [];
}

export function openPath(cards: CardNode[], id: string, closed: Set<string>): boolean {
  const byId = new Map(cards.map(card => [card.id, card]));
  let parent = byId.get(id)?.parentId;
  let changed = false;
  while (parent) {
    if (closed.delete(parent)) changed = true;
    parent = byId.get(parent)?.parentId;
  }
  return changed;
}

export interface ViewPosition {
  path: string;
  zoom: number;
  left: number;
  top: number;
  selected: string | null;
  collapsed: string[];
  orientation: LayoutOrientation;
  mode: CardMode;
}

const storageKey = "visual-card-writer:positions-v1";

function isPosition(value: unknown): value is ViewPosition {
  if (!value || typeof value !== "object") return false;
  const pos = value as Partial<ViewPosition>;
  const validId = (id: unknown) => typeof id === "string" && /^card-\d+(-line-\d+)?$/.test(id);
  return typeof pos.path === "string" && typeof pos.zoom === "number" && pos.zoom > 0 && pos.zoom <= MAX_ZOOM
    && Number.isFinite(pos.top) && Number.isFinite(pos.left)
    && (pos.selected === null || validId(pos.selected)) && Array.isArray(pos.collapsed) && pos.collapsed.every(validId)
    && (pos.mode === "writing" || pos.mode === "structure")
    && (pos.orientation === "vertical" || pos.orientation === "horizontal");
}

function positions(app: App): ViewPosition[] {
  const stored: unknown = app.loadLocalStorage(storageKey);
  return Array.isArray(stored) ? stored.filter(isPosition) : [];
}

export function readPosition(app: App, path: string): ViewPosition | undefined {
  return positions(app).find(item => item.path === path);
}

export function writePosition(app: App, position: ViewPosition): void {
  const previous = positions(app).filter(item => item.path !== position.path);
  app.saveLocalStorage(storageKey, [position, ...previous.slice(0, 49)]);
}
