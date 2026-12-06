import { lstat, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FISHING_ENTRY_MARKER = "fishing-entry-diagnostic.once";
export const FISHING_ENTRY_WARNING = "!Chưa tìm thấy Câu Cá trong Tiên Giới sau 15 giây.";

function inspectFishingEntry() {
  const list = selector => [...document.querySelectorAll(selector)];
  const hasBox = el => !!el?.getClientRects().length;
  const visible = el => {
    if (!hasBox(el)) return false;
    const css = getComputedStyle(el);
    return css.visibility === "visible" && Number(css.opacity || "1") > 0.01;
  };
  const sheets = list(".sheet").filter(hasBox);
  const lobby = sheets.findLast(el => el.getAttribute("aria-label") === "Câu Cá Tiên Giới");
  const launcherSheet = sheets.findLast(el => el.classList.contains("launcher-sheet"));
  const sheet = lobby ?? launcherSheet ?? sheets.at(-1);
  const launcher = document.querySelector(".view.hub .launcher-btn");
  const rect = launcher?.getBoundingClientRect();
  const hit = rect ? document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) : null;
  return {
    gamePath: location.pathname === "/game/" || location.pathname === "/game",
    app: !!document.querySelector("#app"),
    hub: list(".view.hub").some(visible),
    fishRoom: list(".fish-room").some(visible),
    gate: list(".pl-go, .pl-gate, .bt-wrap").some(visible),
    canvas: list("#app canvas").some(visible),
    otherView: list("#app .view:not(.hub):not(.fish-room)").some(visible),
    sheetBoxes: sheets.length,
    sheetsVisible: sheets.filter(visible).length,
    sheetKind: !sheet ? "none" : sheet === lobby ? "fish-lobby" : sheet === launcherSheet ? "launcher"
      : sheet.querySelector(".fish-bag") ? "fish-bag" : sheet.querySelector(".fr-result") ? "weekly-result" : "other",
    gamesTab: visible(sheet?.querySelector('.rc-tab[data-t="games"]')),
    fishItem: visible(sheet?.querySelector('button[data-game="fish"]')),
    roomItems: sheet?.querySelectorAll(".room-item").length ?? 0,
    launcherExists: !!launcher,
    launcherHasBox: hasBox(launcher),
    launcherVisible: visible(launcher),
    launcherDisabled: launcher?.disabled === true || launcher?.getAttribute("aria-disabled") === "true",
    launcherHit: !hit ? "none" : launcher?.contains(hit) ? "launcher" : hit.closest(".sheet") ? "sheet" : "other",
    documentVisible: document.visibilityState === "visible",
  };
}

function shape(raw) {
  const fixed = {};
  for (const key of ["gamePath", "app", "hub", "fishRoom", "gate", "canvas", "otherView", "gamesTab",
    "fishItem", "launcherExists", "launcherHasBox", "launcherVisible", "launcherDisabled", "documentVisible"])
    fixed[key] = raw?.[key] === true;
  for (const key of ["sheetBoxes", "sheetsVisible", "roomItems"])
    fixed[key] = Number.isSafeInteger(raw?.[key]) ? Math.max(0, Math.min(9, raw[key])) : 0;
  fixed.sheetKind = ["none", "fish-lobby", "launcher", "fish-bag", "weekly-result", "other"].includes(raw?.sheetKind)
    ? raw.sheetKind : "other";
  fixed.launcherHit = ["none", "launcher", "sheet", "other"].includes(raw?.launcherHit) ? raw.launcherHit : "other";
  return fixed;
}

function installedWindowsHomeDir() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return null;
  const expected = path.resolve(process.env.LOCALAPPDATA, "AutoHH3D", "LinhSu");
  const parent = fileURLToPath(new URL("../", import.meta.url));
  return path.resolve(parent).toLowerCase() === expected.toLowerCase() ? expected : null;
}

/** Consume an explicit local marker only when a real fishing entry has timed out. */
export function createFishingEntryDiagnostic({
  directory = installedWindowsHomeDir(),
  write = line => console.log(line), // local supervisor stdout, never the job-journal logger
  timeoutMs = 750,
} = {}) {
  const marker = directory ? path.join(directory, FISHING_ENTRY_MARKER) : null;
  let inFlight = false;
  return async page => {
    if (!marker || inFlight) return;
    inFlight = true;
    let timer;
    try {
      const entry = await lstat(marker);
      if (!entry.isFile() || entry.isSymbolicLink()) return;
      await unlink(marker); // one operator opt-in, claimed once even across worker contexts
      const observation = await Promise.race([
        page.evaluate(inspectFishingEntry).then(value => ({ status: "observed", ...shape(value) }),
          () => ({ status: "unavailable" })),
        new Promise(resolve => { timer = setTimeout(() => resolve({ status: "timeout" }), timeoutMs); }),
      ]);
      write("[fish-entry-diag] " + JSON.stringify(observation));
    } catch {
      // Missing marker, filesystem or output failure must not interrupt fishing.
    } finally {
      clearTimeout(timer);
      inFlight = false;
    }
  };
}

export const captureLocalFishingEntry = createFishingEntryDiagnostic();
