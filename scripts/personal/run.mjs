/**
 * Personal edition commands:
 *   node scripts/personal/run.mjs dev      run from source with hot reload
 *   node scripts/personal/run.mjs build    type-check and build dist/ and dist-electron/
 *   node scripts/personal/run.mjs package  package what is already built (Windows only)
 *   node scripts/personal/run.mjs dist     native helpers, build and installer (Windows only)
 */
import { spawn } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const env = {
	...process.env,
	RECORDLY_EDITION: "personal",
	// Never pick up a signing certificate or publish token by accident.
	CSC_IDENTITY_AUTO_DISCOVERY: "false",
};

const bin = (file) => [process.execPath, path.join(root, "node_modules", file)];
const script = (file, ...args) => [process.execPath, path.join(root, "scripts", file), ...args];

const steps = {
	helpers: [
		[process.execPath, "services/recordly-mcp/build.mjs", ".tmp/recordly-mcp", "--universal"],
		// Packaging requires an FFmpeg built from pinned source, not the development binary.
		script("install-pinned-ffmpeg.mjs"),
		script("build-whisper-runtime.mjs"),
		script("build-windows-capture.mjs"),
		script("build-windows-gpu-export.mjs"),
		script("build-nvidia-cuda-compositor.mjs"),
		script("build-cursor-monitor.mjs"),
	],
	dev: [[...bin("vite/bin/vite.js")]],
	build: [
		// Independent, so they run together; both must pass.
		{ together: [bin("typescript/bin/tsc"), [...bin("vite/bin/vite.js"), "build"]] },
		script("normalize-electron-main-cjs.mjs"),
		script("smoke-electron-main-cjs.mjs"),
	],
	package: [
		[
			...bin("electron-builder/cli.js"),
			"--win",
			"--publish",
			"never",
			"--config",
			"electron-builder.personal.cjs",
		],
	],
};
const commands = {
	dev: steps.dev,
	build: steps.build,
	package: steps.package,
	dist: [...steps.helpers, ...steps.build, ...steps.package],
};

const name = process.argv[2];
const command = Object.hasOwn(commands, name ?? "") ? commands[name] : undefined;
if (!command) {
	console.error(`Usage: node scripts/personal/run.mjs <${Object.keys(commands).join("|")}>`);
	process.exit(2);
}
if ((name === "dist" || name === "package") && process.platform !== "win32") {
	console.error("The Windows installer must be built on Windows. See docs/personal/WINDOWS.md.");
	process.exit(2);
}
const run = ([program, ...args]) =>
	new Promise((resolve, reject) => {
		const child = spawn(program, args, { cwd: root, env, stdio: "inherit" });
		child.on("error", reject);
		child.on("exit", (code) => {
			if (code !== 0) console.error(`Failed: ${[path.basename(program), ...args].join(" ")}`);
			resolve(code ?? 1);
		});
	});
for (const step of command) {
	const codes = await Promise.all((step.together ?? [step]).map(run));
	const failed = codes.find((code) => code !== 0);
	if (failed !== undefined) process.exit(failed);
}
