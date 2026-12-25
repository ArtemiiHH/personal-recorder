import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { modules, patches } from "../../scripts/personal/edition";

const root = path.resolve(import.meta.dirname, "../..");

describe("personal edition overrides", () => {
	const swaps = Object.values(modules).flatMap((table) => Object.entries(table));
	it.each(swaps)("%s still exists and has a stand-in", (file, stub) => {
		expect(existsSync(path.join(root, file))).toBe(true);
		expect(existsSync(path.join(root, stub))).toBe(true);
	});

	const edits = Object.values(patches).flatMap((table) => Object.entries(table));
	it.each(edits)("%s still contains the text to patch", (file, list) => {
		let code = readFileSync(path.join(root, file), "utf8").replaceAll("\r\n", "\n");
		for (const { find, replace, count = 1 } of list) {
			expect(code.split(find).length - 1, find).toBe(count);
			code = code.replaceAll(find, () => replace);
		}
	});
});
