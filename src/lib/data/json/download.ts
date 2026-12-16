import type { JSONValue } from "../../types";

export function downloadJson(data: JSONValue, filename: string): void {
	const json = JSON.stringify(data, null, 2);
	const blob = new Blob([json], { type: "application/json" });

	const url = URL.createObjectURL(blob);

	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();

	URL.revokeObjectURL(url);
}

export function createJsonDownloadLink(data: JSONValue, filename: string): HTMLAnchorElement {
	const json = JSON.stringify(data, null, 2);
	const blob = new Blob([json], { type: "application/json" });

	const url = URL.createObjectURL(blob);

	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.textContent = filename;

	return a;
}
