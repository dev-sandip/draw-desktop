// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Command definitions for drawing, workspace, and window actions

export type Command = {
  id: string;
  title: string;
  description: string;
  section: string;
  action: () => void | Promise<void>;
};

type Action = Command["action"];
type CommandOptions = {
  folder: string;
  workspaces: string[];
  activeWorkspace: string;
  showEditorUI: boolean;
  saveDrawing: Action;
  openDrawing: Action;
  createWorkspace: Action;
  switchWorkspace: (name: string) => Promise<void>;
  renameWorkspace: Action;
  deleteWorkspace: Action;
  changeFolder: Action;
  toggleEditorUI: Action;
  setFullscreen: (value: boolean) => Promise<void>;
  zoomToFit: Action;
  exportPNG: Action;
  exportSVG: Action;
  exportJSON: Action;
  insertImage: Action;
  importLibrary: Action;
  exportLibrary: Action;
};

export const SECTIONS = [
  "Workspaces",
  "Storage",
  "Library",
  "Appearance",
  "Display",
  "Canvas",
  "Export",
];

export function createCommands({
  folder, workspaces, activeWorkspace, showEditorUI, saveDrawing, openDrawing, createWorkspace,
  switchWorkspace, renameWorkspace, deleteWorkspace, changeFolder, toggleEditorUI,
  setFullscreen, zoomToFit, exportPNG, exportSVG, exportJSON, insertImage, importLibrary, exportLibrary,
}: CommandOptions): Command[] {
  return [
    {
      id: "open-file",
      title: "Open file",
      description: "Open an Excalidraw or tldraw drawing as a workspace",
      section: "Workspaces",
      action: openDrawing,
    },
    {
      id: "save-drawing",
      title: "Save drawing",
      description: "Save an editable drawing under a chosen name",
      section: "Workspaces",
      action: saveDrawing,
    },
    {
      id: "new-workspace",
      title: "Create workspace",
      description: "Start a new canvas file",
      section: "Workspaces",
      action: createWorkspace,
    },
    ...workspaces.map((name) => ({
      id: `workspace-${name}`,
      title: `Switch to ${name}`,
      description:
        name === activeWorkspace ? "Current workspace" : "Open this workspace",
      section: "Workspaces",
      action: () => switchWorkspace(name),
    })),
    {
      id: "rename-workspace",
      title: "Rename current workspace",
      description: `Rename ${activeWorkspace}`,
      section: "Workspaces",
      action: renameWorkspace,
    },
    {
      id: "delete-workspace",
      title: "Delete current workspace",
      description: "Permanently delete this file",
      section: "Workspaces",
      action: deleteWorkspace,
    },
    {
      id: "change-folder",
      title: "Change save folder",
      description: `Currently: ${folder}`,
      section: "Storage",
      action: changeFolder,
    },
    {
      id: "import-library",
      title: "Import Excalidraw library",
      description: "Open an .excalidrawlib file",
      section: "Library",
      action: importLibrary,
    },
    {
      id: "export-library",
      title: "Export Excalidraw library",
      description: "Save the library as an .excalidrawlib file",
      section: "Library",
      action: exportLibrary,
    },
    {
      id: "toggle-ui",
      title: showEditorUI ? "Hide editor tools" : "Show editor tools",
      description: "Toggle the drawing toolbar and panels",
      section: "Appearance",
      action: toggleEditorUI,
    },
    {
      id: "fullscreen",
      title: "Full screen",
      description: "Expand the window to fill your screen",
      section: "Display",
      action: () => setFullscreen(true),
    },
    {
      id: "exit-fullscreen",
      title: "Exit full screen",
      description: "Leave fullscreen mode",
      section: "Display",
      action: () => setFullscreen(false),
    },
    {
      id: "zoom-fit",
      title: "Zoom to fit",
      description: "Fit all canvas content into view",
      section: "Canvas",
      action: zoomToFit,
    },
    {
      id: "export-png",
      title: "Export as PNG",
      description: "Save canvas as a PNG image",
      section: "Export",
      action: exportPNG,
    },
    {
      id: "export-svg",
      title: "Export as SVG",
      description: "Save canvas as an SVG image",
      section: "Export",
      action: exportSVG,
    },
    {
      id: "export-json",
      title: "Export as JSON",
      description: "Save an editable canvas snapshot",
      section: "Export",
      action: exportJSON,
    },
    {
      id: "insert-image",
      title: "Insert image",
      description: "Place an image file on the canvas",
      section: "Canvas",
      action: insertImage,
    },
  ];
}
