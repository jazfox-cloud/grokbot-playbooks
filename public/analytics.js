const measurementId = "G-HPH0NTQVX8";
const productionHost = "playbooks.ai-slang.com";
const consentKey = "ai_slang_analytics_consent";
const consentGranted = "analytics_granted";
const consentDenied = "denied";

function isProductionHost() {
  return window.location.hostname === productionHost;
}

function gtag() {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

function ensureGtag() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = gtag;
}

function readConsent() {
  try {
    return localStorage.getItem(consentKey);
  } catch {
    return null;
  }
}

function writeConsent(value) {
  try {
    localStorage.setItem(consentKey, value);
  } catch {
    // Consent still updates in memory when localStorage is unavailable.
  }
}

function setDefaultConsent() {
  ensureGtag();
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    wait_for_update: 500,
  });
}

function updateConsent(analyticsStorage) {
  ensureGtag();
  gtag("consent", "update", {
    analytics_storage: analyticsStorage,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

function loadGoogleTag() {
  if (
    !isProductionHost() ||
    document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`)
  ) {
    return;
  }

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.append(script);
}

function configureAnalytics() {
  if (!isProductionHost()) return;
  ensureGtag();
  gtag("js", new Date());
  gtag("config", measurementId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  loadGoogleTag();
}

function showBanner() {
  document.body.classList.add("has-consent-banner");
  const banner = document.querySelector("[data-consent-banner]");
  if (banner) banner.hidden = false;
}

function hideBanner() {
  document.body.classList.remove("has-consent-banner");
  const banner = document.querySelector("[data-consent-banner]");
  if (banner) banner.hidden = true;
}

function grantAnalytics() {
  writeConsent(consentGranted);
  updateConsent("granted");
  configureAnalytics();
  hideBanner();
}

function denyAnalytics() {
  writeConsent(consentDenied);
  updateConsent("denied");
  hideBanner();
}

function bindPrivacyChoices() {
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-consent-accept]")) {
      grantAnalytics();
      return;
    }
    if (target.closest("[data-consent-reject]")) {
      denyAnalytics();
      return;
    }
    if (target.closest("[data-privacy-choices]")) {
      event.preventDefault();
      showBanner();
    }
  });
}

function initialize() {
  setDefaultConsent();
  bindPrivacyChoices();

  if (readConsent() === consentGranted) {
    updateConsent("granted");
    configureAnalytics();
    hideBanner();
  } else if (readConsent() === consentDenied) {
    updateConsent("denied");
    hideBanner();
  } else {
    showBanner();
  }
}

initialize();
