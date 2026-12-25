import { readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

/**
 * Build-time changes for the personal edition. Upstream files stay untouched:
 * whole modules are swapped for stand-ins, and small in-file changes are exact
 * text patches. A target that moved, or text that no longer matches, fails the
 * build and names the entry to update. See CLAUDE.md.
 */
const root = path.resolve(import.meta.dirname, "../..");
const identity = JSON.parse(readFileSync(path.join(root, "src/personal/identity.json"), "utf8"));
const name: string = identity.productName;

type Target = "renderer" | "main" | "preload";
type Patch = { find: string; replace: string; count?: number };

const NOTHING = "src/personal/stubs/nothing.tsx";
const ONBOARDING = "src/personal/stubs/onboarding.ts";
const SERVICES = "electron/personal/services.ts";
const EDITOR = "src/components/video-editor";

export const modules: Record<Target, Record<string, string>> = {
	renderer: {
		"src/components/billing/UpgradeButton.tsx": NOTHING,
		"src/components/billing/PricingModal.tsx": NOTHING,
		"src/components/billing/upgradePrompts.ts": "src/personal/stubs/upgradePrompts.ts",
		"src/components/announcements/AnnouncementDialog.tsx": NOTHING,
		"src/components/announcements/LiveAnnouncementNotifications.tsx": NOTHING,
		"src/components/announcements/EditorAnnouncementBanner.tsx": NOTHING,
		"src/components/feedback/FeedbackDialog.tsx": NOTHING,
		"src/components/feedback/ErrorReportButton.tsx": NOTHING,
		"src/components/auth/RecordlyAccountMenu.tsx": NOTHING,
		"src/components/auth/AccountSettings.tsx": "src/personal/stubs/AboutSettings.tsx",
		"src/components/ui/RecordlyMark.tsx": "src/personal/stubs/RecordlyMark.tsx",
		[`${EDITOR}/cloud/CloudShareButton.tsx`]: NOTHING,
		[`${EDITOR}/dashboard/SidebarCards.tsx`]: NOTHING,
		[`${EDITOR}/dashboard/AppUpdateSettings.tsx`]: NOTHING,
		[`${EDITOR}/layout/AppUpdateButton.tsx`]: NOTHING,
		"src/lib/auth/onboardingSignIn.ts": ONBOARDING,
		"src/shared/onboarding.ts": ONBOARDING,
	},
	main: {
		"src/shared/onboarding.ts": ONBOARDING,
		"electron/ipc/register/announcements.ts": SERVICES,
		"electron/ipc/register/cloudBilling.ts": SERVICES,
		"electron/ipc/register/cloudShare.ts": SERVICES,
		"electron/ipc/register/desktopLicense.ts": SERVICES,
		"electron/packagedRelease.ts": SERVICES,
		"electron/releaseVersions.ts": SERVICES,
	},
	preload: {},
};

const HIDE = ' style={{ display: "none" }}';
export const patches: Record<Target, Record<string, Patch[]>> = {
	renderer: {
		// Always export to this computer; there is no share-link destination.
		[`${EDITOR}/layout/EditorExportMenu.tsx`]: [
			{
				find: "const { publishDestination: destination, setPublishDestination: setDestination } =\n\t\tprops.exportSettings;",
				replace:
					'const destination = "local" as "local" | "link";\n\tconst [setDestination] = useState(() => (_: string) => undefined);',
			},
			{ find: '{(!isExporting || destination === "link") && (', replace: "{false && (" },
			{ find: 'uiText("ui.publish")', replace: 'uiText("common.actions.export")', count: 3 },
			{
				find: "rounded-none bg-transparent px-5 pt-0",
				replace: "rounded-none bg-transparent px-5 pt-5",
			},
		],
		[`${EDITOR}/dashboard/DashboardSidebar.tsx`]: [
			{
				find: 'onClick={() => setSection("shared")}',
				replace: `onClick={() => setSection("shared")}${HIDE}`,
			},
			{
				find: "onClick={() => setFeedbackOpen(true)}",
				replace: `onClick={() => setFeedbackOpen(true)}${HIDE}`,
			},
		],
		[`${EDITOR}/dashboard/ProjectCard.tsx`]: [
			{ find: 'id="share"', replace: `id="share"${HIDE}` },
		],
		[`${EDITOR}/SettingsSections.tsx`]: [
			{ find: 't("settings.categories.account", "Account")', replace: '"About"' },
			{
				find: '(category) => category !== "developer"',
				replace: '(category) => category !== "updates" && (category !== "developer"',
			},
			{ find: "|| import.meta.env.DEV,\n", replace: "|| import.meta.env.DEV),\n" },
		],
		[`${EDITOR}/dashboard/DashboardSettings.tsx`]: [
			{ find: 't("settings.account.title", "Account")', replace: '"About"' },
		],
		// Web wallpapers need a Recordly account and its search service.
		[`${EDITOR}/settings/BackgroundSettings.tsx`]: [
			{
				find: '\t\t\t\t\t\t{ value: "web", label: tSettings("background.web", "Web") },\n',
				replace: "",
			},
		],
		"src/components/feedback/AppErrorBoundary.tsx": [
			{ find: "Recordly ran into a problem", replace: `${name} ran into a problem` },
		],
	},
	main: {
		"electron/updater.ts": [
			{ find: 'process.env.RECORDLY_DISABLE_AUTO_UPDATES === "1"', replace: "true" },
		],
		"electron/appPaths.ts": [
			{
				find: "const portableDir = resolvePortableDataDir({",
				replace: `app.setName(${JSON.stringify(name)});
if (!app.isPackaged && !app.commandLine.hasSwitch("user-data-dir"))
	app.setPath("userData", path.join(app.getPath("appData"), ${JSON.stringify(name)}));
const portableDir = resolvePortableDataDir({`,
			},
			{ find: '"Recordly-dev"', replace: JSON.stringify(`${name}-dev`) },
			{
				find: 'app.getPath("videos"), "Recordly"',
				replace: `app.getPath("videos"), ${JSON.stringify(name)}`,
			},
		],
		"electron/windows.ts": [
			{ find: 'title: "Recordly",', replace: `title: ${JSON.stringify(name)},` },
		],
		"electron/ipc/register/sources.ts": [
			{
				find: 'showErrorBox("Recordly", error)',
				replace: `showErrorBox(${JSON.stringify(name)}, error)`,
			},
		],
		// Leave the official app's recordly:// links alone.
		"electron/authCallback.ts": [
			{
				find: '"recordly-dev" : "recordly"',
				replace:
					JSON.stringify(`${identity.packageName}-dev`) +
					" : " +
					JSON.stringify(identity.packageName),
			},
		],
		"electron/main.ts": [
			{ find: "app.setAsDefaultProtocolClient(", replace: "void (", count: 2 },
			{
				find: '"dev.recordly.app.dev" : "dev.recordly.app"',
				replace:
					JSON.stringify(`${identity.appId}.dev`) +
					" : " +
					JSON.stringify(identity.appId),
			},
			{
				find: 'path.join(app.getPath("appData"), "Recordly-dev", "app-links")',
				replace: `path.join(app.getPath("appData"), ${JSON.stringify(`${name}-dev`)}, "app-links")`,
			},
			{
				find: 'protocol: "recordly-dev"',
				replace: `protocol: ${JSON.stringify(`${identity.packageName}-dev`)}`,
			},
			{
				find: "return `app-icons/${baseName}-${size}.png`;",
				replace: "return `personal/icon-${size}.png`;",
			},
			{ find: ': "Recordly";', replace: `: ${JSON.stringify(name)};` },
			{
				find: "intro: claimFirstRunIntro(),",
				replace: "intro: (void claimFirstRunIntro, false),",
			},
			// The Help menu held only "Check for updates".
			{
				find: '{\n\t\t\tlabel: nativeT("help"),\n\t\t\tsubmenu: [createUpdateMenuItem()],\n\t\t},',
				replace: "",
			},
		],
	},
	preload: {},
};

export const isPersonalEdition = () => process.env.RECORDLY_EDITION === "personal";

// Blank values win over any .env file, so no hosted service can be configured by accident.
if (isPersonalEdition())
	for (const key of [
		"VITE_SUPABASE_URL",
		"VITE_SUPABASE_PUBLISHABLE_KEY",
		"VITE_CLOUD_SHARE_ENDPOINT",
		"RECORDLY_WALLPAPER_SEARCH_URL",
		"RECORDLY_UNSPLASH_ACCESS_KEY",
	])
		process.env[key] = "";

const posix = (file: string) => file.replaceAll("\\", "/");
const relative = (id: string) => posix(path.relative(root, id.split("?")[0]));

/** Returns no plugins for a normal upstream build. */
export function editionPlugins(target: Target): Plugin[] {
	if (!isPersonalEdition()) return [];
	const swaps = modules[target];
	const edits = patches[target];
	const used = new Set<string>();
	return [
		{
			name: "personal-edition-csp",
			enforce: "post",
			transformIndexHtml: {
				order: "post",
				handler: (html) => html.replaceAll(" https://videos.recordly.dev", ""),
			},
		},
		{
			name: `personal-edition-${target}`,
			enforce: "pre",
			load(id) {
				const file = relative(id);
				const stub = Object.hasOwn(swaps, file) ? swaps[file] : undefined;
				if (!stub) return;
				used.add(file);
				return `export * from ${JSON.stringify(posix(path.join(root, stub)))};`;
			},
			transform(code, id) {
				const file = relative(id);
				// Upstream asks forks not to use its name as their own branding.
				if (/^src\/i18n\/locales\/.+\.json$/.test(file))
					return { code: code.replaceAll("Recordly", name), map: null };
				if (!Object.hasOwn(edits, file)) return;
				let next = code.replaceAll("\r\n", "\n");
				for (const { find, replace, count = 1 } of edits[file]) {
					const found = next.split(find).length - 1;
					if (found !== count)
						this.error(
							`Personal edition patch for ${file} matched ${found} times, expected ${count}: ${find}`,
						);
					next = next.replaceAll(find, () => replace);
				}
				used.add(file);
				return { code: next, map: null };
			},
			transformIndexHtml: {
				order: "pre",
				handler: (html) =>
					html
						.replace("<title>Recordly</title>", `<title>${name}</title>`)
						.replaceAll("app-icons/recordly-mark.svg", "personal/mark.svg")
						.replaceAll("app-icons/recordly-32.png", "personal/icon-32.png"),
			},
			buildEnd(error) {
				if (error || this.meta.watchMode) return;
				const missing = [...Object.keys(swaps), ...Object.keys(edits)].filter(
					(file) => !used.has(file),
				);
				if (missing.length)
					this.error(
						`Personal edition targets are no longer part of the ${target} build: ${missing.join(", ")}`,
					);
			},
		},
	];
}
