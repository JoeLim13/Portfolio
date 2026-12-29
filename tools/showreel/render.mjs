// Renders reel.html frame by frame into the site's showreel. Needs Chrome and ffmpeg.
//   npm i --no-save playwright-core && node tools/showreel/render.mjs [output folder]
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const FPS = 30;
const PARTS = 3; // rendered side by side
const out = process.argv[2] ?? fileURLToPath(new URL("../../public/media", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "reel-"));
const browser = await chromium.launch({ channel: "chrome", args: ["--allow-file-access-from-files"] });

async function part(n) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on("pageerror", (e) => { throw e; });
  await page.goto(new URL("reel.html", import.meta.url).href, { waitUntil: "networkidle" });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]).then(() => {}));
  const frames = Math.round((await page.evaluate(() => total)) * FPS);
  const file = join(tmp, `${n}.mp4`);
  const ffmpeg = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", `${FPS}`, "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-crf", "21", "-preset", "veryfast", "-pix_fmt", "yuv420p", file], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, fail) => ffmpeg.on("close", (code) => (code ? fail(new Error(`ffmpeg exited with ${code}`)) : ok())));
  for (let i = Math.floor((frames * n) / PARTS); i < Math.floor((frames * (n + 1)) / PARTS); i++) {
    await page.evaluate((s) => { seek(s); }, i / FPS);
    ffmpeg.stdin.write(await page.screenshot({ type: "jpeg", quality: 92 }));
  }
  ffmpeg.stdin.end();
  await done;
  return file;
}

try {
  const files = await Promise.all(Array.from({ length: PARTS }, (_, n) => part(n)));
  writeFileSync(join(tmp, "list.txt"), files.map((f) => `file '${f}'`).join("\n"));
  const video = join(out, "showreel.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), "-c", "copy", "-movflags", "+faststart", video]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "2.2", "-i", video, "-frames:v", "1", "-q:v", "4", join(out, "showreel.jpg")]);
  // the small silent version that plays inside the page
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-vf", "scale=640:-2,fps=24", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out, "showreel-preview.mp4")]);
  console.log(`wrote ${video}`);
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
