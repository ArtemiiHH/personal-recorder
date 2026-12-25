import { ipcMain } from "electron";
import type { CloudBillingResult } from "../../src/types/cloudBilling";
import type { LicenseResult } from "../../src/types/desktopLicense";

/** Local answers for hosted services this edition does not have. Nothing here uses the network. */
const unavailable = { success: false, error: "Not available in this edition." };

export function registerAnnouncementHandlers() {
	ipcMain.handle("announcements:get", () => null);
}

export function registerCloudBillingHandlers() {
	ipcMain.handle("cloud-billing-cancel", () => ({ success: true }));
	ipcMain.handle("cloud-billing", (): CloudBillingResult => unavailable);
}

export function registerCloudShareHandlers() {
	for (const channel of [
		"cloud-share-begin-export",
		"cloud-share-manage",
		"cloud-share-upload",
		"cloud-share-update-token",
		"cloud-share-cancel",
	])
		ipcMain.handle(channel, () => unavailable);
}

export function registerDesktopLicenseHandlers() {
	ipcMain.handle("desktop-license", (): LicenseResult => ({ state: "unconfigured" }));
	return async () => false;
}

export const readPackagedRelease = () => ({ official: false, hasUpdateFeed: false });

export const findReleaseUpdateFeed = async () => null;
export const createReleaseVersionCatalog = () => ({
	list: async () => [],
	installer: () => null,
});
