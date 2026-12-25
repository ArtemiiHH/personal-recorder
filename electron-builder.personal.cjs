const { readFileSync } = require("node:fs");
const path = require("node:path");
const JSON5 = require("json5");
const identity = require("./src/personal/identity.json");

/** Windows installer for the personal edition. Everything not set here comes from upstream. */
module.exports = function personalConfiguration() {
	const base = JSON5.parse(readFileSync(path.join(__dirname, "electron-builder.json5"), "utf8"));
	// Upstream's staged self-update hook serves its own updater, which this edition does not have.
	const { include: _stagedUpdate, ...nsis } = base.nsis;
	const { protocols: _signInLinks, ...shared } = base;
	return {
		...shared,
		appId: identity.appId,
		productName: identity.productName,
		copyright: "Modified build of Recordly by its contributors. GNU AGPL-3.0.",
		extraMetadata: {
			// Becomes the publisher name Windows shows; credit to upstream is in copyright and About.
			author: { name: identity.productName },
			name: identity.packageName,
			productName: identity.productName,
			description: `${identity.productName}, an independent modified build of Recordly`,
		},
		directories: { ...base.directories, output: "release/personal" },
		publish: null,
		win: {
			...base.win,
			target: [{ target: "nsis", arch: ["x64"] }],
			icon: "build/personal/icon.ico",
			executableName: identity.executableName,
			artifactName: `${identity.executableName}-Setup-\${version}-\${arch}.\${ext}`,
		},
		nsis: { ...nsis, shortcutName: identity.productName },
	};
};
