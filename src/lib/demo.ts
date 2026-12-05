/**
 * Public demo account.
 * User/bot/key management and password change are disabled for the demo user;
 * customer/job/dealer/note operations are open (data resets every night).
 */
export const DEMO_EMAIL = "demo@example.com";

export function isDemoUser(u: { email: string } | null | undefined): boolean {
  return !!u && u.email.toLowerCase() === DEMO_EMAIL;
}

/** Standard response for operations disabled on the demo account */
export const DEMO_BLOCKED = "This action is disabled for the demo account.";
