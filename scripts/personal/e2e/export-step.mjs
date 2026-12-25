import fs from "node:fs";
import path from "node:path";
export default async function ({ ed, outDir, ps, until, sleep, log, app }) {
	// Upstream says "Publish"; the personal edition says "Export" and has no destination choice.
	const publish = ed.getByRole("button", { name: "Publish", exact: true });
	const upstream = (await publish.count()) > 0;
	await (upstream ? publish : ed.getByRole("button", { name: "Export", exact: true }))
		.first()
		.click();
	await sleep(800);
	await ed.screenshot({ path: path.join(outDir, "publish-menu.png") });
	const target = path.join(outDir, "export.mp4");
	fs.rmSync(target, { force: true });
	if (upstream) await ed.getByRole("row", { name: "Save to device" }).click({ timeout: 5000 });
	await sleep(700);
	await ed.screenshot({ path: path.join(outDir, "save-panel.png") });
	const t = Date.now();
	const dlg = ps("savedialog.ps1", "-RootPid", String(app.pid), "-Target", target);
	const go = ed.getByRole("button", { name: "Export Video" }).last();
	await go.click({ timeout: 5000 });
	// The dialog keeps its default name, so collect only the file this run created and move it out of Downloads.
	const dl = path.join(process.env.USERPROFILE, "Downloads");
	const made = await until(
		"file",
		() => {
			if (fs.existsSync(target)) return target;
			if (dlg.exitCode === 1) throw new Error("dialog");
			const f = fs
				.readdirSync(dl)
				.find(
					(n) =>
						/^Untitled Project.*\.mp4$/.test(n) &&
						fs.statSync(path.join(dl, n)).birthtimeMs > t &&
						fs.statSync(path.join(dl, n)).size > 0,
				);
			return f && path.join(dl, f);
		},
		60000,
	);
	if (made !== target) {
		await sleep(1000);
		fs.renameSync(made, target);
	}
	let size = -1;
	await until("stable size", async () => {
		const s = fs.statSync(target).size;
		const ok = s === size;
		size = s;
		await sleep(700);
		return ok;
	});
	log(`exported ${size} bytes in ${((Date.now() - t) / 1000).toFixed(1)}s`);
	await ed.screenshot({ path: path.join(outDir, "after-export.png") });
}
