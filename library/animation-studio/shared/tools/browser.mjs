// Opens a page of a film project in a hidden browser. Uses the browser that is already on the computer.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function findBrowser() {
  const env = process.env, list = [env.HYPERFRAMES_BROWSER_PATH, env.CHROME_PATH, "/opt/pw-browsers/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  for (const root of [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA]) if (root) list.push(join(root, "Google/Chrome/Application/chrome.exe"), join(root, "Microsoft/Edge/Application/msedge.exe"));
  const found = list.find((p) => p && existsSync(p));
  if (!found) throw new Error("No Chrome, Edge or Chromium found. Set HYPERFRAMES_BROWSER_PATH to the browser program.");
  return found;
}
export async function openPage(file, { width = 1080, height = 1920 } = {}) {
  const { default: puppeteer } = await import("puppeteer-core");
  const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: ["--allow-file-access-from-files", ...(process.platform === "linux" ? ["--no-sandbox"] : [])] });
  const page = await browser.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.setViewport({ width, height });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return { browser, page, errors };
}
