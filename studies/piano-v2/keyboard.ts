const preference = "inside-piano.shortcuts";

export function shortcutsEnabled() {
  try {
    return localStorage.getItem(preference) !== "off";
  } catch {
    return true;
  }
}
export function saveShortcuts(enabled: boolean) {
  try {
    localStorage.setItem(preference, enabled ? "on" : "off");
  } catch {
    // The visit still keeps its own preference in memory.
  }
}

// Include the repetition controls in the shadow tree, but leave input,
// native dialogs, disclosures and the course picker to their own handlers.
export function inWorkspace(event: KeyboardEvent) {
  if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey)
    return false;
  const path = event.composedPath();
  return (
    path.some(
      (el) => el instanceof HTMLElement && el.hasAttribute("data-workspace"),
    ) &&
    !path.some(
      (el) =>
        el instanceof HTMLElement &&
        (el.isContentEditable ||
          el.matches(
            "input,textarea,select,dialog,summary,[popover],[role=textbox]",
          )),
    )
  );
}
