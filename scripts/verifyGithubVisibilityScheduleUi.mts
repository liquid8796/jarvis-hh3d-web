import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/postcss";
import { build, type Plugin } from "esbuild";
import postcss from "postcss";
import { chromium, type Locator } from "playwright-core";
import type { GithubVisibilitySchedule } from "../src/lib/validation/githubVisibilitySchedule";

type FixtureState = {
  admin: boolean;
  owner: boolean;
  guards: number;
  writes: GithubVisibilitySchedule[];
  invalidated: string[];
  holdSave: boolean;
  finishSave?: () => void;
  saveError?: Error;
};
type FixtureWindow = Window & {
  visibilityFixture: FixtureState;
  invokeVisibilitySave: (previous: null, data: FormData) => Promise<{ ok: boolean; message: string }>;
};

const fixtureModules: Record<string, string> = {
  "@/lib/auth/guards": `export async function requireAdmin() {
    const state = window.visibilityFixture;
    state.guards++;
    if (!state.admin) throw new Error("Forbidden");
    return { roles: state.owner ? ["gia-chu"] : ["chuong-mon"] };
  }`,
  "@/lib/services/settings": `export async function saveGithubVisibilitySchedule(schedule) {
    const state = window.visibilityFixture;
    if (state.saveError) throw state.saveError;
    state.writes.push(structuredClone(schedule));
    if (state.holdSave) await new Promise(resolve => {
      state.finishSave = () => { delete state.finishSave; resolve(); };
    });
  }
  export async function saveQuestSchedules() {
    throw new Error("Quest fixture should not save during visibility tests");
  }`,
  "next/cache": `export function revalidatePath(path) {
    window.visibilityFixture.invalidated.push(path);
  }`,
};
const offlineSettings: Plugin = {
  name: "offline-visibility-settings",
  setup(plugin) {
    plugin.onResolve({ filter: /^(next\/cache|@\/lib\/(auth\/guards|services\/settings))$/ }, ({ path }) => ({
      path,
      namespace: "visibility-ui-fixture",
    }));
    plugin.onLoad({ filter: /.*/, namespace: "visibility-ui-fixture" }, ({ path }) => ({
      contents: fixtureModules[path],
      loader: "js",
    }));
  },
};

const bundle = await build({
  stdin: {
    contents: `
      import { createRoot } from "react-dom/client";
      import { AdminTabs } from "./src/app/admin/AdminTabs";
      import { QuestScheduleForm } from "./src/app/admin/QuestScheduleForm";
      import { GithubVisibilityScheduleForm } from "./src/app/admin/GithubVisibilityScheduleForm";
      import { saveGithubVisibilityScheduleAction } from "./src/app/actions/githubVisibilitySchedule";
      window.visibilityFixture = {
        admin:true, owner:true, guards:0, writes:[], invalidated:[], holdSave:false,
      };
      window.invokeVisibilitySave = saveGithubVisibilityScheduleAction;
      createRoot(document.getElementById("root")).render(
        <main className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
          <AdminTabs initialKey={new URL(window.location.href).searchParams.get("tab") ?? undefined} tabs={[
            {key:"monDo",label:"Môn Đồ",pane:<p>Sổ bộ môn đồ</p>},
            {key:"damDao",label:"Đàm Đạo",pane:null},
            {key:"giaoDien",label:"Giao Diện",pane:null},
            {key:"baoTri",label:"Bảo Trì",pane:null},
            {key:"scheduler",label:"Scheduler",pane:<div className="flex flex-col gap-6">
              <QuestScheduleForm initialRules={[]} />
              <GithubVisibilityScheduleForm
                initialSchedule={{enabled:false,visibility:"public",windows:[]}}
                initialStatus={new URL(window.location.href).searchParams.has("status") ? {
                  lastRunAt:"2026-11-28T13:30:00.000Z",desiredVisibility:"private",
                  checked:2,changed:1,failed:1,skipped:0,
                  results:[
                    {slug:"sample-account/workflow-repository-with-a-long-name-for-responsive-validation",ok:true,changed:true,note:"Đã đổi repository sang Private.",checkedAt:"2026-11-28T13:30:00.000Z"},
                    {slug:"sample-account/workflow-denied",ok:false,changed:false,note:"Chưa đổi được visibility. Kiểm tra quyền quản trị repository.",checkedAt:"2026-11-28T13:30:00.000Z"},
                  ],
                } : undefined}
              />
            </div>},
            {key:"banTin",label:"Bản Tin",pane:null},
            {key:"khoGithub",label:"Kho GitHub",pane:null},
          ]} />
        </main>
      );
    `,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  jsx: "automatic",
  platform: "browser",
  format: "iife",
  write: false,
  plugins: [offlineSettings],
});
const cssPath = "src/app/globals.css";
const css = await postcss([tailwindcss()]).process(readFileSync(cssPath, "utf8"), { from: cssPath });
const mobileCss = readFileSync("src/app/mobile.css", "utf8");
const artifacts = ".tmp-watch/scheduler-visibility-ui";
mkdirSync(artifacts, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors: string[] = [];
try {
  const page = await browser.newPage({ locale: "en-US", viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.fulfill({
    contentType: "text/html",
    body: '<!doctype html><html lang="vi"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div></body></html>',
  }));
  const loadPage = async (tab: string) => {
    await page.goto(`http://visibility-schedule.test/admin?tab=${tab}`);
    await page.addStyleTag({ content: css.css + mobileCss });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.getByRole("heading", { name: "Lịch Repository Visibility" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Scheduler", exact: true }).getAttribute("aria-pressed"), "true");
  };
  await loadPage("quest");
  assert.equal(await page.getByRole("button", { name: "Quest", exact: true }).count(), 0);
  const form = page.getByRole("form", { name: "Lịch Repository Visibility" });
  const toggle = form.getByLabel("Áp dụng lịch visibility");
  const select = form.getByLabel("Trong khung giờ");
  const save = form.getByRole("button", { name: "Lưu lịch visibility", exact: true });
  const feedback = form.getByRole("status");
  const add = form.getByRole("button", { name: "Thêm khung giờ visibility", exact: true });
  const clock = (label: string) => form.getByRole("group", { name: label, exact: true });
  const readClock = async (group: Locator) => [
    await group.getByRole("combobox", { name: "Giờ", exact: true }).inputValue(),
    await group.getByRole("combobox", { name: "Phút", exact: true }).inputValue(),
  ].join(":");
  const setClock = async (group: Locator, time: string) => {
    const [hours, minutes] = time.split(":");
    await group.getByRole("combobox", { name: "Giờ", exact: true }).selectOption(hours);
    await group.getByRole("combobox", { name: "Phút", exact: true }).selectOption(minutes);
  };
  const state = () => page.evaluate(() => {
    const fixture = (window as unknown as FixtureWindow).visibilityFixture;
    return { guards: fixture.guards, writes: fixture.writes, invalidated: fixture.invalidated };
  });
  const layout = async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    assert.equal(await form.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      return Array.from(element.querySelectorAll("select,button,input[type=checkbox]")).every(control => {
        const rect = control.getBoundingClientRect();
        return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
      });
    }), true, "all controls fit the form");
  };

  assert.equal(await toggle.isChecked(), false, "new schedule starts disabled");
  assert.equal(await page.locator('input[type="time"]').count(), 0, "locale-independent 24-hour pickers");
  assert.equal(await select.inputValue(), "public");
  await form.getByRole("paragraph").filter({ hasText: /^Private — riêng tư$/ }).waitFor();
  await select.selectOption("private");
  await form.getByRole("paragraph").filter({ hasText: /^Public — công khai$/ }).waitFor();
  await select.selectOption("public");
  await form.getByRole("paragraph").filter({ hasText: /^Private — riêng tư$/ }).waitFor();

  const malformedResults = await page.evaluate(async () => {
    const host = window as unknown as FixtureWindow;
    const missing = await host.invokeVisibilitySave(null, new FormData());
    const bad = new FormData();
    bad.set("githubVisibilitySchedule", "{");
    const malformed = await host.invokeVisibilitySave(null, bad);
    const oversized = new FormData();
    oversized.set("githubVisibilitySchedule", " ".repeat(16_385));
    return [missing.ok, malformed.ok, (await host.invokeVisibilitySave(null, oversized)).ok];
  });
  assert.deepEqual(malformedResults, [false, false, false]);
  for (const access of ["admin", "owner"] as const) {
    const rejected = await page.evaluate(async (key) => {
      const host = window as unknown as FixtureWindow;
      host.visibilityFixture[key] = false;
      try {
        await host.invokeVisibilitySave(null, new FormData());
        return false;
      } catch {
        return true;
      } finally {
        host.visibilityFixture[key] = true;
      }
    }, access);
    assert.equal(rejected, true, `authorization precedes parsing for ${access}`);
  }
  assert.equal((await state()).writes.length, 0);

  await toggle.check();
  await save.click();
  await feedback.waitFor();
  assert.equal((await state()).writes.length, 0, "enabled empty schedule rejected");

  await add.click();
  await setClock(clock("Bắt đầu 1"), "23:30");
  await setClock(clock("Kết thúc 1"), "23:30");
  await save.click();
  await feedback.waitFor();
  assert.equal((await state()).writes.length, 0, "equal start/end rejected");
  assert.equal(await readClock(clock("Bắt đầu 1")), "23:30", "rejected draft retained");
  await setClock(clock("Kết thúc 1"), "02:15");

  await page.getByRole("button", { name: "Môn Đồ", exact: true }).click();
  assert.equal(new URL(page.url()).searchParams.has("tab"), false);
  await page.getByRole("button", { name: "Scheduler", exact: true }).click();
  assert.equal(new URL(page.url()).searchParams.get("tab"), "scheduler");
  assert.equal(await readClock(clock("Kết thúc 1")), "02:15", "draft retained across tabs");

  await add.click();
  await setClock(clock("Bắt đầu 2"), "01:30");
  await setClock(clock("Kết thúc 2"), "03:00");
  await save.click();
  await feedback.waitFor();
  assert.equal((await state()).writes.length, 0, "overlapping midnight windows rejected");
  await setClock(clock("Bắt đầu 2"), "09:05");
  await setClock(clock("Kết thúc 2"), "10:10");
  await add.click();
  await form.getByRole("button", { name: "Xóa khung giờ visibility 3", exact: true }).click();
  assert.equal(await clock("Bắt đầu 3").count(), 0);

  await page.evaluate(() => { (window as unknown as FixtureWindow).visibilityFixture.holdSave = true; });
  await save.click();
  await page.waitForFunction(() => Boolean((window as unknown as FixtureWindow).visibilityFixture.finishSave));
  assert.equal(await toggle.isDisabled(), true);
  assert.equal(await select.isDisabled(), true);
  assert.equal(await clock("Bắt đầu 1").getByRole("combobox", { name: "Giờ", exact: true }).isDisabled(), true);
  assert.equal(await add.isDisabled(), true);
  assert.equal(await form.getByRole("button", { name: "Đang lưu…" }).isDisabled(), true);
  await page.evaluate(() => {
    const fixture = (window as unknown as FixtureWindow).visibilityFixture;
    fixture.holdSave = false;
    fixture.finishSave?.();
  });
  await feedback.filter({ hasText: /Đã lưu/ }).waitFor();
  assert.deepEqual((await state()).writes, [{
    enabled: true, visibility: "public",
    windows: [{ start: "23:30", end: "02:15" }, { start: "09:05", end: "10:10" }],
  }]);
  assert.deepEqual((await state()).invalidated, ["/admin"]);
  assert.equal(await readClock(clock("Bắt đầu 1")), "23:30");

  await layout();
  await form.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/mobile-390.png`, fullPage: true });
  await form.screenshot({ path: `${artifacts}/mobile-visibility-form.png` });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await layout();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${artifacts}/desktop-1440.png`, fullPage: true });

  await select.selectOption("private");
  assert.equal(await feedback.count(), 0, "editing hides stale save feedback");
  await page.evaluate(() => {
    (window as unknown as FixtureWindow).visibilityFixture.saveError = new Error("private database credential detail");
  });
  await save.click();
  await feedback.filter({ hasText: /Chưa lưu được/ }).waitFor();
  assert.equal((await feedback.textContent())?.includes("credential"), false);
  assert.equal(await select.inputValue(), "private", "failed save retains draft");
  await page.evaluate(() => { delete (window as unknown as FixtureWindow).visibilityFixture.saveError; });
  await save.click();
  await feedback.filter({ hasText: /Đã lưu/ }).waitFor();
  assert.equal((await state()).writes.at(-1)?.visibility, "private");

  await toggle.uncheck();
  await save.click();
  await feedback.filter({ hasText: /tắt lịch visibility/ }).waitFor();
  assert.equal((await state()).writes.at(-1)?.enabled, false);
  assert.equal((await state()).writes.at(-1)?.windows.length, 2, "disable retains configured hours");
  await form.getByRole("button", { name: "Xóa khung giờ visibility 2", exact: true }).click();
  await form.getByRole("button", { name: "Xóa khung giờ visibility 1", exact: true }).click();
  await save.click();
  await feedback.filter({ hasText: /Đã lưu/ }).waitFor();
  assert.deepEqual((await state()).writes.at(-1)?.windows, [], "disabled schedule may clear windows");

  await loadPage("scheduler");
  await toggle.waitFor();
  assert.equal(await toggle.isChecked(), false);
  await form.getByText("Chưa có kết quả kiểm tra.", { exact: false }).waitFor();

  await loadPage("scheduler&status=populated");
  const runStatus = form.getByRole("region", { name: "Lần kiểm tra gần nhất" });
  await runStatus.getByText("Đã kiểm tra: 2 · Đã đổi: 1 · Lỗi: 1 · Bỏ qua: 0", { exact: true }).waitFor();
  const details = runStatus.getByText("Chi tiết từng repository", { exact: true });
  await details.click();
  await runStatus.getByText("sample-account/workflow-denied", { exact: true }).waitFor();
  await runStatus.getByText("Chưa đổi được visibility. Kiểm tra quyền quản trị repository.", { exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await layout();
  await form.screenshot({ path: `${artifacts}/mobile-status-expanded.png` });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await layout();
  await page.screenshot({ path: `${artifacts}/desktop-status-expanded.png`, fullPage: true });
  await details.focus();
  await details.press("Enter");
  assert.equal(await runStatus.getByText("sample-account/workflow-denied", { exact: true }).isVisible(), false, "details toggle closes by keyboard");
  assert.deepEqual(errors, [], "no uncaught UI errors");
  console.log("PASS: Scheduler alias, visibility inversion, 24-hour windows, validation, pending locks, permissions, save/error recovery, desktop/mobile layout");
  console.log(`Screenshots: ${artifacts}`);
} finally {
  await browser.close();
}
