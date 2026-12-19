import type { TFile, Workspace, WorkspaceLeaf } from "obsidian";
import type { MarkdownOpenLocation } from "./settings";

/** Navigate by source line so duplicate heading titles remain unambiguous. */
export async function openCardInMarkdown(
  workspace: Workspace,
  source: WorkspaceLeaf,
  file: Pick<TFile, "path">,
  line: number,
  location: MarkdownOpenLocation,
  previous?: WorkspaceLeaf
): Promise<WorkspaceLeaf> {
  // The user may have navigated to a different note in the original destination.
  const leaf = previous && previous !== source && workspace.getLeavesOfType("markdown").includes(previous)
    && previous.getViewState().state?.file === file.path
    ? previous
    : location === "right"
      ? workspace.createLeafBySplit(source, "vertical", false)
      : workspace.getLeaf("tab");
  await leaf.setViewState({
    type: "markdown",
    state: { file: file.path, mode: "source" },
    active: true
  }, { line: Math.max(0, line - 1), focus: true });
  await workspace.revealLeaf(leaf);
  return leaf;
}
