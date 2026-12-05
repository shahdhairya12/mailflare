/**
 * `fetch` for a URL somebody else chose. The self-hosted Node server installs a version that checks the address it
 * actually connects to (`server/runtime/public-fetch.ts`), closing the gap between the DNS check and the request.
 * Elsewhere this is the platform's `fetch`. Never follow redirects automatically in either runtime;
 * callers that need redirects must validate each destination before issuing a new request.
 */
export function publicFetch(input: string | URL, init?: RequestInit): Promise<Response> {
	const guarded = (globalThis as { __mailflarePublicFetch?: typeof publicFetch }).__mailflarePublicFetch;
	const options: RequestInit = { ...init, redirect: init?.redirect === "error" ? "error" : "manual" };
	return guarded ? guarded(input, options) : fetch(input, options);
}
