export const sharedTabHeader = "x-zn-tab";

export function isSharedTabId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
}

export function sharedTabCookieName(tabId: string | null) {
  return isSharedTabId(tabId) ? `zn_session_${tabId}` : undefined;
}
