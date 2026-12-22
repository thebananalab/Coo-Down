/**
 * Anonymous counters on GoatCounter: no cookies, no ids, no third-party script (just this request).
 * Site code = the "xxx" in https://xxx.goatcounter.com. Empty means nothing is ever sent.
 */
const SITE: string = import.meta.env["VITE_GOATCOUNTER"] ?? "";

export type GameEvent =
  | "partida_terminada"
  | "reto_abierto"
  | "reto_enviado"
  | "reto_devuelto"
  | "diario_hecho"
  | "diario_racha_2";

/** Pure so it can be tested. Level and time from a challenge link are never included, only `src`. */
export function countUrl(
  site: string,
  hit: { path: string; event?: boolean; referrer?: string; src?: string | null },
): string {
  const q = new URLSearchParams({ p: hit.path });
  if (hit.event) q.set("e", "true");
  if (hit.referrer) q.set("r", hit.referrer);
  if (hit.src) q.set("q", `?utm_source=${encodeURIComponent(hit.src.slice(0, 30))}`);
  q.set("rnd", Math.random().toString(36).slice(2, 7));
  return `https://${site}.goatcounter.com/count?${q}`;
}

function send(hit: Parameters<typeof countUrl>[1]) {
  if (!SITE || !import.meta.env.PROD || /^(localhost|127\.)/.test(location.hostname)) return;
  // Respect browsers that ask not to be tracked, and skip automated ones.
  if (navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  if (navigator.webdriver) return;
  try {
    const url = countUrl(SITE, hit);
    if (!navigator.sendBeacon?.(url)) new Image().src = url;
  } catch {
    // Counting must never get in the way of playing.
  }
}

/** One visit. Call before the app cleans the address bar: `?src=tiktok` tells channels apart. */
export function countVisit() {
  const embedded = window.self !== window.top;
  send({
    path: embedded ? "/embed" : "/",
    referrer: document.referrer,
    src: new URLSearchParams(location.search).get("src"),
  });
}

export function track(event: GameEvent) {
  send({ path: event, event: true });
}
