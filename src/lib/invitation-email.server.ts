import { IdentityError } from "@lovableapis/identity";

import { getIdentity } from "./identity.server";

export type InvitationEmailResult = { sent: boolean; reason: "" | "not_published" | "has_account" | "unavailable" };

/**
 * Emails the invited person a link to create their account. The role itself is never in the
 * link: it is applied on the server once they sign in with the invited address.
 */
export async function sendInvitationEmail(email: string): Promise<InvitationEmailResult> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = new URL(getRequest().url).origin;
    await getIdentity().inviteUser({ email, origin });
    return { sent: true, reason: "" };
  } catch (error) {
    if (error instanceof IdentityError) {
      // Invitation links only open on the published app, never on a preview.
      if (error.reason === "ORIGIN_NOT_PUBLISHED" || error.reason === "ORIGIN_NOT_REGISTERED") return { sent: false, reason: "not_published" };
      if (error.reason === "EMAIL_ALREADY_EXISTS") return { sent: false, reason: "has_account" };
    }
    console.error("[invitation] email unavailable", error instanceof Error ? error.message : error);
    return { sent: false, reason: "unavailable" };
  }
}
