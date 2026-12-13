import type { LicenseEntitlements } from "./types";

/** The independent AGPL fork's local feature policy, not a Paymug license.
 *  These are product capabilities, never user or mailbox access permissions.
 */
export function getSelfHostedEntitlements(): LicenseEntitlements {
  return {
    plan: "self-hosted",
    canCustomizeBranding: true,
    canManageAccounts: true,
    canShareMailboxes: true,
    accountSeatLimit: null,
    canForwardEmail: true,
  };
}
