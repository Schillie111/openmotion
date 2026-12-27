// Saves the character sheets of a film project as pictures: node sheets.mjs <project>
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { openPage } from "./browser.mjs";

const dir = resolve(process.argv[2] || "."), out = join(dir, "02-characters/sheets");
const { browser, page, errors } = await openPage(join(dir, "sheets.html"), { width: 1960, height: 1000 });
try {
  await page.waitForFunction("window.sheetsReady", { timeout: 60000 });
  mkdirSync(out, { recursive: true });
  const all = await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => [c.id, c.toDataURL("image/png")]));
  for (const [id, data] of all) writeFileSync(join(out, `${id}.png`), Buffer.from(data.split(",")[1], "base64"));
  console.log(`${all.length} sheets saved in ${out}`);
} finally { await browser.close(); }
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
