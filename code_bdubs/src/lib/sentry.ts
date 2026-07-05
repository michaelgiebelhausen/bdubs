// Sentry init with aggressive PII scrubbing (PRD § Security):
// emails, tokens, and anything coordinate-shaped never leave the device.
import * as Sentry from "@sentry/react-native";

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/g;
const TOKEN_RE = /(eyJ[\w-]+\.[\w-]+\.[\w-]+|sk-[\w-]{10,}|pk\.[\w-]{10,})/g;
// lat/lng pairs like "34.4531, -82.8563" or lat=34.45&lng=-82.85
const COORD_RE = /-?\d{1,3}\.\d{3,}\s*[,;&]\s*(lng=|lon=)?-?\d{1,3}\.\d{3,}/g;

function scrub(value: string): string {
  return value.replace(EMAIL_RE, "[email]").replace(TOKEN_RE, "[token]").replace(COORD_RE, "[coords]");
}

function scrubDeep(obj: unknown): unknown {
  if (typeof obj === "string") return scrub(obj);
  if (Array.isArray(obj)) return obj.map(scrubDeep);
  if (obj && typeof obj === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = /lat|lng|lon|coord|email|token|password/i.test(k) ? "[scrubbed]" : scrubDeep(v);
    }
    return out;
  }
  return obj;
}

export function initSentry(): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return; // silently a no-op until the DSN exists
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
    beforeSend(event) {
      if (event.message) event.message = scrub(event.message);
      if (event.request) delete event.request;
      if (event.user) event.user = { id: event.user.id }; // id only, never email
      if (event.extra) event.extra = scrubDeep(event.extra) as Record<string, unknown>;
      event.breadcrumbs = event.breadcrumbs?.map((b) => ({
        ...b,
        message: b.message ? scrub(b.message) : b.message,
        data: b.data ? (scrubDeep(b.data) as Record<string, unknown>) : b.data,
      }));
      return event;
    },
  });
}

export { Sentry };
