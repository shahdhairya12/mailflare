import { createContext, useContext, useEffect } from "react";
import type { ProviderStateKind } from "@/lib/domains/provider-state-types";
import type { DomainSetupSnapshot } from "@/lib/domains/setup-snapshot-types";

/** The saved setup that came with the DNS view; sections start from it while they refresh. */
export const SetupSnapshotContext = createContext<DomainSetupSnapshot | undefined>(undefined);

// The DNS view may be closed and reopened without losing its latest fetched
// setup data. Cache immutable replacements against the original server snapshot.
const remembered = new WeakMap<DomainSetupSnapshot, DomainSetupSnapshot>();

export function useSetupSnapshot() {
	const source = useContext(SetupSnapshotContext);
	return source ? remembered.get(source) ?? source : undefined;
}

function remember(source: DomainSetupSnapshot, update: (current: DomainSetupSnapshot) => DomainSetupSnapshot) {
	remembered.set(source, update(remembered.get(source) ?? source));
}

export function useRememberResendKey(configured: boolean | null) {
	const source = useContext(SetupSnapshotContext);
	useEffect(() => {
		if (source && configured !== null) remember(source, current => ({
			...current, resendKey: { ...current.resendKey, configured },
		}));
	}, [source, configured]);
}

export function useRememberAws(aws: DomainSetupSnapshot["aws"]) {
	const source = useContext(SetupSnapshotContext);
	useEffect(() => {
		if (source && aws) remember(source, current => ({ ...current, aws }));
	}, [source, aws]);
}

/**
 * Writes what a section now shows back into the snapshot. The page keeps the DNS view while it is closed, so
 * reopening starts from this instead of what first arrived.
 */
export function useRememberSetup(kind: ProviderStateKind, value: unknown) {
	const source = useContext(SetupSnapshotContext);
	useEffect(() => {
		if (source && value) remember(source, current => ({ ...current, states: { ...current.states, [kind]: value } }));
	}, [source, kind, value]);
}
