// Usage: node scripts/personal/e2e/run.mjs <absolute exe path> <absolute output dir> [app args, e.g. "."]
// Windows only. Drives record -> editor -> MP4 export through the real UI in a throwaway profile.
// Covers the screen with a test pattern and moves the mouse for about 17 seconds.
// Lists every remote host the app contacts in network.json. E2E_OFFLINE=1 also blocks remote hosts in
// Chromium's network stack, which covers all windows and Electron's net module.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const [exe, outDir, ...appArgs] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");
fs.mkdirSync(outDir, { recursive: true });
const profile = fs.mkdtempSync(path.join(outDir, "profile-"));
fs.writeFileSync(
	path.join(profile, "app-settings.json"),
	JSON.stringify({
		"recordly.locale": "en",
		"recordly.onboarding.v1.seen": true,
		"recordly.onboarding.introStarted": new Date().toISOString(),
	}),
);
const T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + "s", ...a);
const app = spawn(
	exe,
	[
		...appArgs,
		`--user-data-dir=${profile}`,
		"--lang=en",
		"--remote-debugging-address=127.0.0.1",
		"--remote-debugging-port=0",
		`--log-net-log=${path.join(outDir, "netlog.json")}`,
		...(process.env.E2E_OFFLINE === "1"
			? ["--proxy-server=127.0.0.1:9", "--proxy-bypass-list=127.0.0.1;localhost"]
			: []),
	],
	{
		env: { ...process.env, RECORDLY_DISABLE_AUTO_UPDATES: "1" },
		stdio: [
			"ignore",
			fs.openSync(path.join(outDir, "app.log"), "w"),
			fs.openSync(path.join(outDir, "app.err.log"), "w"),
		],
	},
);
const ps = (file, ...a) =>
	spawn(
		"powershell.exe",
		[
			"-NoProfile",
			"-ExecutionPolicy",
			"Bypass",
			"-File",
			path.join(import.meta.dirname, file),
			...a,
		],
		{ stdio: "inherit" },
	);
// The net log misses Node's own sockets, so also sample the process tree's TCP connections.
const sockets = path.join(outDir, "sockets.txt");
fs.rmSync(sockets, { force: true });
const sampler = ps("sockets.ps1", "-RootPid", String(app.pid), "-Out", sockets);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 30000) {
	const end = Date.now() + ms;
	let last;
	while (Date.now() < end) {
		try {
			const v = await fn();
			if (v) return v;
		} catch (e) {
			last = e;
		}
		await sleep(200);
	}
	throw new Error(`timeout: ${what} ${last ?? ""}`);
}
let browser,
	code = 0;
try {
	const ep = await until("devtools", () => {
		const [p, s] = fs
			.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8")
			.trim()
			.split(/\r?\n/);
		return s && `ws://127.0.0.1:${p}${s}`;
	});
	browser = await chromium.connectOverCDP(ep);
	const pages = () => browser.contexts().flatMap((c) => c.pages());
	const win = (t) => pages().find((p) => new URL(p.url()).searchParams.get("windowType") === t);
	const hud = await until("hud", () => win("hud-overlay"));
	await hud.getByRole("button", { name: "Record", exact: true }).waitFor({ timeout: 30000 });
	log("HUD ready");
	const source = await hud.evaluate(async () => {
		const s = await window.electronAPI.getSources({
			types: ["screen"],
			thumbnailSize: { width: 1, height: 1 },
		});
		const r = await window.electronAPI.selectSource(s[0]);
		return { id: r?.id, name: r?.name, n: s.length };
	});
	log("source", JSON.stringify(source));
	await sleep(500);
	const ready = path.join(outDir, "ready.txt");
	fs.rmSync(ready, { force: true });
	// Cover the screen with the pattern BEFORE capture starts so the real desktop is never recorded.
	const stim = ps("stimulus.ps1", "-Seconds", "17", "-Ready", ready);
	const covered = new Promise((r) => stim.on("exit", r));
	await until("pattern on screen", () => fs.existsSync(ready), 15000);
	await sleep(400);
	await hud.getByRole("button", { name: "Record", exact: true }).click();
	const stop = hud.getByRole("button", { name: "Stop", exact: false }).first();
	await stop.waitFor({ timeout: 12000 });
	log("recording");
	await sleep(8000);
	if (stim.exitCode !== null)
		throw new Error("pattern closed while recording; discarding this run");
	await stop.click();
	log("stopped");
	await covered;
	const ed = await until("editor", () => win("editor"), 40000);
	ed.on("console", (m) => {
		if (m.type() === "error") log("[editor]", m.text().slice(0, 200));
	});
	await until(
		"editor loaded",
		() =>
			ed.evaluate(() => {
				const v = document.querySelector("video");
				return v && v.duration > 1;
			}),
		40000,
	);
	await sleep(4000);
	await ed.screenshot({ path: path.join(outDir, "editor.png") });
	fs.writeFileSync(
		path.join(outDir, "editor-buttons.json"),
		JSON.stringify(
			await ed.evaluate(() =>
				[...document.querySelectorAll("button,[role=button],[role=menuitem]")]
					.map((b) => (b.getAttribute("aria-label") || b.textContent || "").trim())
					.filter(Boolean),
			),
			null,
			1,
		),
	);
	log("editor loaded; buttons listed");
	const rec = path.join(profile, "recordings");
	log(
		"recordings:",
		JSON.stringify(fs.readdirSync(rec).map((f) => [f, fs.statSync(path.join(rec, f)).size])),
	);
	const hook = path.join(import.meta.dirname, "export-step.mjs");
	if (fs.existsSync(hook))
		await (await import("file:///" + hook.replaceAll("\\", "/"))).default({
			ed,
			outDir,
			ps,
			until,
			sleep,
			log,
			app,
		});
} catch (e) {
	code = 1;
	log("FAILED", e.stack);
	for (const [i, p] of (browser?.contexts().flatMap((c) => c.pages()) ?? []).entries()) {
		console.log(p.url());
		await p
			.screenshot({ path: path.join(outDir, `fail-${i}.png`), timeout: 4000 })
			.catch(() => undefined);
	}
} finally {
	await Promise.race([browser?.close().catch(() => undefined), sleep(1500)]);
	app.kill();
	await sleep(1500);
	sampler.kill();
	const lines = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
	const requested = lines(path.join(outDir, "netlog.json")).match(
		/(?<="url":")(?:https?|wss?):\/\/[^/"]+/g,
	);
	const network = {
		requested: [...new Set(requested ?? [])].filter(
			(url) => !/\/\/(127\.0\.0\.1|localhost)(:|$)/.test(url),
		),
		connected: [...new Set(lines(sockets).split(/\r?\n/).filter(Boolean))],
	};
	fs.writeFileSync(path.join(outDir, "network.json"), JSON.stringify(network, null, 1));
	log("remote network:", JSON.stringify(network));
	process.exit(code);
}
