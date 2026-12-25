/**
 * Type-only check that every stand-in still fits the module it replaces.
 * `npm run typecheck` fails here when upstream changes a signature.
 */
import type * as services from "../../electron/personal/services";
import type * as about from "./stubs/AboutSettings";
import type * as nothing from "./stubs/nothing";
import type * as onboarding from "./stubs/onboarding";
import type * as mark from "./stubs/RecordlyMark";
import type * as prompts from "./stubs/upgradePrompts";

type Fits<Stub, Real> =
	Pick<Stub, Extract<keyof Stub, keyof Real>> extends Pick<Real, Extract<keyof Real, keyof Stub>>
		? keyof Real & keyof Stub extends never
			? "nothing replaced"
			: true
		: "signature changed";

export type Contracts = [
	Check<Fits<typeof nothing, typeof import("@/components/billing/UpgradeButton")>>,
	Check<Fits<typeof nothing, typeof import("@/components/billing/PricingModal")>>,
	Check<Fits<typeof nothing, typeof import("@/components/announcements/AnnouncementDialog")>>,
	Check<
		Fits<
			typeof nothing,
			typeof import("@/components/announcements/LiveAnnouncementNotifications")
		>
	>,
	Check<
		Fits<typeof nothing, typeof import("@/components/announcements/EditorAnnouncementBanner")>
	>,
	Check<Fits<typeof nothing, typeof import("@/components/feedback/FeedbackDialog")>>,
	Check<Fits<typeof nothing, typeof import("@/components/feedback/ErrorReportButton")>>,
	Check<Fits<typeof nothing, typeof import("@/components/auth/RecordlyAccountMenu")>>,
	Check<Fits<typeof nothing, typeof import("@/components/video-editor/cloud/CloudShareButton")>>,
	Check<Fits<typeof nothing, typeof import("@/components/video-editor/dashboard/SidebarCards")>>,
	Check<
		Fits<typeof nothing, typeof import("@/components/video-editor/dashboard/AppUpdateSettings")>
	>,
	Check<Fits<typeof nothing, typeof import("@/components/video-editor/layout/AppUpdateButton")>>,
	Check<Fits<typeof prompts, typeof import("@/components/billing/upgradePrompts")>>,
	Check<Fits<typeof onboarding, typeof import("@/shared/onboarding")>>,
	Check<Fits<typeof onboarding, typeof import("@/lib/auth/onboardingSignIn")>>,
	Check<Fits<typeof mark, typeof import("@/components/ui/RecordlyMark")>>,
	Check<Fits<typeof about, typeof import("@/components/auth/AccountSettings")>>,
	Check<Fits<typeof services, typeof import("../../electron/ipc/register/announcements")>>,
	Check<Fits<typeof services, typeof import("../../electron/ipc/register/cloudBilling")>>,
	Check<Fits<typeof services, typeof import("../../electron/ipc/register/cloudShare")>>,
	Check<Fits<typeof services, typeof import("../../electron/ipc/register/desktopLicense")>>,
	Check<Fits<typeof services, typeof import("../../electron/packagedRelease")>>,
	Check<Fits<typeof services, typeof import("../../electron/releaseVersions")>>,
];
type Check<T extends true> = T;
