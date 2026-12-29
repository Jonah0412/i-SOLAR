// Counts enquiries and demo use for analytics. It does nothing until
// content/site.json has an analyticsId. No names, numbers or bills are sent.
import settings from "../content/site.json";

type Events = "enquiry_ready" | "quote_ready" | "calculator_result" | "demo_open" | "whatsapp_open";

export function track(event: Events, detail: Record<string, string> = {}) {
  if (!settings.analyticsId) return;
  (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.("event", event, detail);
}

/** Loads Google Analytics, once, when there is an id for it. */
export function startTracking() {
  const id: string = settings.analyticsId;
  if (!id) return;
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  w.dataLayer = w.dataLayer ?? [];
  w.gtag = function () {
    // Google reads the arguments object itself, not an array.
    w.dataLayer!.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", id);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
  // The demo and WhatsApp links are counted wherever they are.
  document.addEventListener("click", (e) => {
    const link = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link) return;
    if (link.href.startsWith("https://wa.me/")) track("whatsapp_open");
    else if (/\/app\/(\?|$)/.test(link.href)) track("demo_open");
  });
}
