// Login is switched off while the app is being tested. Set REQUIRE_LOGIN back to true
// to bring back the login/register screens.
export const REQUIRE_LOGIN = false;

// Turn on once "Anonymous" sign-in is enabled in the Firebase console (Authentication →
// Sign-in method). Each phone then gets a real Firebase account id, which the security
// rules need, and the first launch moves the phone's old id over to it.
// Order: enable in console → set true → open the app on every phone → deploy rules.
export const USE_ANONYMOUS_AUTH = false;

// Before spaces, phones without login shared one "family" by name. On first launch with
// spaces, the phone joins the space the migration script made from that family.
export const DEFAULT_FAMILY = "highbeam@dev.com";
export const GUEST_FAMILY_KEY = "guestFamily";
