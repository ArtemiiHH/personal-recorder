import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** This edition's own mark. Keep in step with public/personal/mark.svg. */
export function RecordlyMark({ className, style }: { className?: string; style?: CSSProperties }) {
	return (
		<svg
			viewBox="0 0 64 64"
			aria-hidden="true"
			className={cn("inline-block size-4 shrink-0", className)}
			style={style}
		>
			<path
				d="M8 22V14a6 6 0 0 1 6-6h8M42 8h8a6 6 0 0 1 6 6v8M56 42v8a6 6 0 0 1-6 6h-8M22 56h-8a6 6 0 0 1-6-6v-8"
				fill="none"
				stroke="currentColor"
				strokeWidth="6"
				strokeLinecap="round"
			/>
			<circle cx="32" cy="32" r="12" fill="currentColor" />
		</svg>
	);
}
