/**
 * Regenerates the app icons from build/personal/icon.svg: node scripts/personal/icons.mjs
 * Needs a Playwright browser, or CHROMIUM_PATH set to any Chrome or Chromium.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, "../..");
const svg = await readFile(path.join(root, "build/personal/icon.svg"), "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
const png = async (size) => {
	await page.setViewportSize({ width: size, height: size });
	await page.setContent(
		`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
	);
	return page.screenshot({ omitBackground: true });
};

const publicDirectory = path.join(root, "public/personal");
await mkdir(publicDirectory, { recursive: true });
for (const size of [32, 128, 512])
	await writeFile(path.join(publicDirectory, `icon-${size}.png`), await png(size));

// An .ico file is a directory of PNG images.
const sizes = [16, 24, 32, 48, 64, 128, 256];
const images = [];
for (const size of sizes) images.push(await png(size));
await browser.close();
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((size, index) => {
	const entry = 6 + index * 16;
	header.writeUInt8(size % 256, entry);
	header.writeUInt8(size % 256, entry + 1);
	header.writeUInt16LE(1, entry + 4);
	header.writeUInt16LE(32, entry + 6);
	header.writeUInt32LE(images[index].length, entry + 8);
	header.writeUInt32LE(offset, entry + 12);
	offset += images[index].length;
});
await writeFile(path.join(root, "build/personal/icon.ico"), Buffer.concat([header, ...images]));
