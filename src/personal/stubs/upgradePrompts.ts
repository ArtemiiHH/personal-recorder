const nothing = () => undefined;
const prompt = { scheduleExportUpgradePrompt: nothing, cancelExportUpgradePrompt: nothing };

export const isKnownFreePlan = () => false;
export const useUpgradeHeading = (_reason: unknown, fallback: string) => fallback;
export const useExportUpgradePrompt = () => prompt;
