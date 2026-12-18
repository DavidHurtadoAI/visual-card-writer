import { describe, expect, it, vi } from "vitest";
import type { App } from "obsidian";
import { TFile } from "obsidian";
import { mountNativeEditor } from "../src/native-editor";

vi.mock("obsidian", () => ({ TFile: class {} }));

function setup(doc = "# Test") {
  const writeFile = vi.fn();
  const finish = vi.fn();
  const remove = vi.fn();
  const destroy = vi.fn();
  const cm = { dispatch: vi.fn(), state: { doc: { toString: () => doc } } };
  const host = { createDiv: () => ({ remove }), cloneNode: () => ({}) };
  const mounted: Base[] = [];
  class Base {
    text = "";
    editMode: { cm: typeof cm } | null = null;
    load() { mounted.push(this); this.showPreview(); }
    unload() { this.save(this.text); this.destroyEditor(); }
    save(value: string) { this.text = value; }
    showPreview() { /* Reading mode */ }
    showEditor() { this.editMode = { cm }; }
    destroyEditor() { destroy(); }
  }
  class FileEmbed extends Base {
    save(value: string) { writeFile(value); }
    load() { throw new Error("Must not load a full note"); }
  }
  const app = { embedRegistry: { getEmbedCreator: () => () => new FileEmbed() } };
  const mount = () => mountNativeEditor(app as unknown as App, host as unknown as HTMLElement,
    new TFile(), "# Test", [], finish);
  return { mount, remove, destroy, finish, writeFile, cm, owner: () => mounted[0] };
}

describe("native fragment editor", () => {
  it("uses the shared editor without loading or saving the file embed", () => {
    const h = setup();
    const editor = h.mount();
    expect(editor?.cm).toBe(h.cm);
    expect(h.cm.dispatch).toHaveBeenCalledOnce();
    expect(h.finish).not.toHaveBeenCalled();
    h.owner()?.save("only a fragment");
    h.owner()?.showPreview();
    expect(h.finish).toHaveBeenCalledOnce();
    editor?.dispose();
    expect(h.destroy).toHaveBeenCalledOnce();
    expect(h.remove).toHaveBeenCalledOnce();
    expect(h.writeFile).not.toHaveBeenCalled();
  });

  it("cleans up and falls back when the loaded text would change", () => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const h = setup("truncated");
      expect(h.mount()).toBeNull();
      expect(h.destroy).toHaveBeenCalledOnce();
      expect(h.remove).toHaveBeenCalledOnce();
      expect(h.writeFile).not.toHaveBeenCalled();
    } finally { warning.mockRestore(); }
  });
});
