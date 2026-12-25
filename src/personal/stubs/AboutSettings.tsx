import { Button } from "@/components/ui/button";
import identity from "../identity.json";

const UPSTREAM = "https://github.com/webadderallorg/Recordly";

/** Replaces the account page. Carries the attribution and licence notice AGPL-3.0 requires. */
export function AccountSettings() {
	return (
		<section className="settings-group space-y-3 py-4! text-sm">
			<p className="font-semibold">{identity.productName}</p>
			<p>
				An independent, modified build of Recordly for personal use. It is not affiliated
				with or endorsed by Recordly. Recordly was created by Young Yu Chen and
				contributors.
			</p>
			<p>
				Licensed under the GNU Affero General Public License v3.0, without any warranty. You
				may use, change and redistribute it under that licence. The licence and third-party
				notices are in the installed app's resources\licenses folder.
			</p>
			<Button
				size="sm"
				variant="secondary"
				onClick={() => void window.electronAPI.openExternalUrl(UPSTREAM)}
			>
				Original source code
			</Button>
		</section>
	);
}
