// Usage: node scripts/personal/e2e/tour.mjs <absolute exe path> <absolute output dir> [app args, e.g. "."]
// Windows only. Opens Home and every settings page in a fresh profile with the network allowed, saves
// screenshots, and lists remote connections. Records nothing.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("@playwright/test");
const [exe, outDir, ...appArgs] = process.argv.slice(2);
fs.rmSync(path.join(outDir, "sockets.txt"), { force: true });
fs.mkdirSync(outDir, { recursive: true });
const profile = fs.mkdtempSync(path.join(outDir, "profile-"));
const netlog = path.join(outDir, "netlog.json");
const app = spawn(
	exe,
	[
		...appArgs,
		`--user-data-dir=${profile}`,
		"--lang=en",
		"--remote-debugging-address=127.0.0.1",
		"--remote-debugging-port=0",
		`--log-net-log=${netlog}`,
	],
	{ stdio: "ignore" },
);
const sampler = spawn("powershell.exe", [
	"-NoProfile",
	"-ExecutionPolicy",
	"Bypass",
	"-File",
	path.join(import.meta.dirname, "sockets.ps1"),
	"-RootPid",
	String(app.pid),
	"-Out",
	path.join(outDir, "sockets.txt"),
]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(what, find, ms = 30000) {
	for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) {
		const found = await Promise.resolve()
			.then(find)
			.catch(() => undefined);
		if (found) return found;
	}
	throw new Error(`timeout: ${what}`);
}
let failed = false;
let browser;
try {
	const endpoint = await until("devtools", () => {
		const [port, id] = fs
			.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8")
			.trim()
			.split(/\r?\n/);
		return id && `ws://127.0.0.1:${port}${id}`;
	});
	browser = await chromium.connectOverCDP(endpoint);
	const pages = () => browser.contexts().flatMap((context) => context.pages());
	const kind = (page) => new URL(page.url()).searchParams.get("windowType");
	const hud = await until("recording controls", () =>
		pages().find((page) => kind(page) === "hud-overlay"),
	);
	await hud.getByRole("button", { name: "Record", exact: true }).waitFor();
	console.log("first window:", kind(hud), "| windows:", pages().map(kind).join(", "));
	await hud.evaluate(() => void window.electronAPI.showProjectDashboard());
	const home = await until("home", () =>
		pages().find((page) => page !== hud && kind(page) !== "hud-overlay"),
	);
	const settings = home.getByRole("button", { name: "Settings", exact: true });
	await settings.first().waitFor({ timeout: 15000 });
	await sleep(1500);
	console.log("title:", await home.title());
	await home.screenshot({ path: path.join(outDir, "home.png") });
	await settings.first().click();
	const tabs = home.getByRole("tab");
	await tabs.first().waitFor();
	const names = await tabs.allInnerTexts();
	console.log("settings pages:", names.join(", "));
	const branded = new Set();
	const scan = async () => {
		const shown = await home.evaluate(() => document.body.innerText);
		for (const line of shown.match(/.*Recordly.*/g) ?? []) branded.add(line);
	};
	for (const name of names) {
		await home.getByRole("tab", { name, exact: true }).click();
		await sleep(500);
		await scan();
		await home.screenshot({ path: path.join(outDir, `settings-${name}.png`) });
	}
	console.log("visible 'Recordly':", [...branded]);
	await sleep(5000);
} catch (error) {
	failed = true;
	console.error(error);
} finally {
	await Promise.race([browser?.close().catch(() => undefined), sleep(1500)]);
	app.kill();
	await sleep(1500);
	sampler.kill();
}
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");
const hosts = read(netlog).match(/(?<="url":")(?:https?|wss?):\/\/[^/"]+/g) ?? [];
console.log(
	"remote requests:",
	[...new Set(hosts)].filter((url) => !/\/\/(127\.0\.0\.1|localhost)(:|$)/.test(url)),
	"remote sockets:",
	read(path.join(outDir, "sockets.txt")).split(/\r?\n/).filter(Boolean),
);
process.exit(failed ? 1 : 0);
