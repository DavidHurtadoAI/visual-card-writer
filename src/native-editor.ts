import type { App, Component, Scope, TFile } from "obsidian";
import { StateEffect, type Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

// Private surface of the shared base of Canvas text cards and Markdown embeds.
// Never load a file embed or give it a chance to write a fragment as a file.
interface Embed extends Component {
  editable: boolean;
  text: string;
  editMode: { cm: EditorView; parseFrontmatter: boolean } | null;
  showEditor(): void;
  showPreview(): void;
  destroyEditor(): void;
  save(text: string): void;
  applyScope(scope: Scope | null): void;
  getFoldInfo(): unknown;
  onMarkdownFold(): void;
}
type EmbedClass = new (app: App, container: HTMLElement, file: TFile | null) => Embed;
type Registry = {
  getEmbedCreator(file: TFile): ((context: { app: App; containerEl: HTMLElement; depth: number },
    file: TFile, subpath: string) => object) | null;
};

function resolveBase(app: App, host: HTMLElement, file: TFile): EmbedClass | null {
  const registry = (app as App & { embedRegistry?: Registry }).embedRegistry;
  const create = registry?.getEmbedCreator?.(file);
  if (!create) return null;
  // A detached, never loaded probe. The file-aware subclass is intentionally bypassed.
  const containerEl = host.cloneNode(false) as HTMLElement;
  const probe = create({ app, containerEl, depth: 0 }, file, "");
  const base = Object.getPrototypeOf(Object.getPrototypeOf(probe) as object) as Partial<Embed> | null;
  if (!base || typeof base.showEditor !== "function" || typeof base.destroyEditor !== "function" ||
      typeof base.showPreview !== "function" || typeof base.save !== "function") return null;
  return base.constructor as EmbedClass;
}

export interface NativeCardEditor {
  cm: EditorView;
  dispose(): void;
}

export function mountNativeEditor(app: App, host: HTMLElement, file: TFile, text: string,
  extensions: Extension, finish: () => void): NativeCardEditor | null {
  const container = host.createDiv({ cls: "vcw-native-editor" });
  container.title = ""; // Keep the card drag instructions out of the editor.
  let instance: Embed | null = null;
  let scope: Scope | null = null;
  let active = false;
  function applyScope(next: Scope | null): void {
    if (scope === next) return;
    if (scope) app.keymap.popScope(scope);
    scope = next;
    if (scope) app.keymap.pushScope(scope);
  }
  function dispose(): void {
    active = false;
    try {
      instance?.unload();
    } finally {
      instance = null;
      applyScope(null);
      container.remove();
    }
  }
  try {
    const Base = resolveBase(app, host, file);
    if (!Base) throw new Error("Unsupported Markdown embed API");
    class CardEmbed extends Base {
      // Only the card view's transaction listener may persist changes.
      save(value: string): void { this.text = value; }
      getFoldInfo(): null { return null; }
      onMarkdownFold(): void { /* Folding is local to this edit. */ }
      applyScope(next: Scope | null): void { applyScope(next); }
      showPreview(): void {
        if (active) finish();
        else super.showPreview();
      }
    }
    instance = new CardEmbed(app, container, file);
    instance.editable = true;
    instance.text = text;
    instance.load();
    instance.showEditor();
    const mode = instance.editMode;
    if (!mode || mode.cm.state.doc.toString() !== text) throw new Error("Unexpected card contents");
    mode.parseFrontmatter = false;
    const cm = mode.cm;
    cm.dispatch({ effects: StateEffect.appendConfig.of(extensions) });
    active = true;
    return { cm, dispose };
  } catch (error) {
    dispose();
    console.warn("Visual Card Writer: native editor unavailable, using basic editor", error);
    return null;
  }
}
