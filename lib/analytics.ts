/*
 * Google Analytics is delivered through this Google Tag Manager container.
 * GTM is loaded only after the visitor accepts analytics in the consent notice.
 */
export const GTM_CONTAINER_ID = "GTM-NVVR9VWL";

export const CONSENT_KEY = "rk-consent";
// Version 2 asks existing visitors again because the analytics provider changed.
export const CONSENT_VERSION = 2;
export const OPEN_CONSENT_EVENT = "rk:open-consent";

export type ConsentRecord = { analytics: boolean; at: string; v: number };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function readConsent(): ConsentRecord | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentRecord;
    return parsed.v === CONSENT_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export function saveConsent(analytics: boolean) {
  const record: ConsentRecord = { analytics, at: new Date().toISOString(), v: CONSENT_VERSION };
  try { window.localStorage.setItem(CONSENT_KEY, JSON.stringify(record)); } catch { /* storage blocked: choice lasts this visit only */ }
  return record;
}

export function loadAnalytics() {
  if (!GTM_CONTAINER_ID || document.getElementById("google-tag-manager")) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };

  // Analytics is allowed; advertising storage and personalisation remain disabled.
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

  const script = document.createElement("script");
  script.id = "google-tag-manager";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_CONTAINER_ID)}`;
  document.head.appendChild(script);
}

export async function revokeAnalytics() {
  window.gtag?.("consent", "update", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });

  // Let GA finish processing the denial before deleting its cookies. GA can
  // otherwise refresh the session cookie just after an immediate deletion.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 150));

  clearAnalyticsCookies();
}

export function clearAnalyticsCookies() {
  // Remove first-party Google Analytics cookies before reloading without GTM.
  const domainParts = window.location.hostname.split(".");
  const domains = [window.location.hostname];
  if (domainParts.length > 1 && !/^\d+(\.\d+){3}$/.test(window.location.hostname)) {
    domains.push(`.${domainParts.slice(-2).join(".")}`);
  }
  // Delete the host-only form last so no domain-specific cleanup can refresh it.
  domains.push("");

  document.cookie.split(";").forEach((cookie) => {
    const name = cookie.split("=")[0]?.trim();
    if (!name || (name !== "_gid" && !name.startsWith("_ga"))) return;
    domains.forEach((domain) => {
      const domainAttribute = domain ? `; Domain=${domain}` : "";
      document.cookie = `${name}=; Max-Age=0; Path=/${domainAttribute}; SameSite=Lax`;
    });
  });
}

/* Opens the consent notice again, e.g. from the footer's "Privacy choices" link. */
export function openConsentNotice() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
