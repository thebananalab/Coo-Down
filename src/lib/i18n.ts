import { useSyncExternalStore } from "react";
import { getSettings, subscribeSettings } from "./settings";

export type Lang = "es" | "en";

type Dict = Record<string, string>;

const es: Dict = {
  "app.title": "Espanta Palomas",
  "menu.sub": "Desliza el dedo sobre las palomas. ¡Cuanto más rápido, más estrellas!",
  "world.cables": "Cables de luz",
  "world.tejados": "Tejados",
  "world.balcones": "Balcones",
  "level.n": "Nivel {n}",
  "daily.title": "Reto diario",
  "daily.sub": "Un nivel nuevo cada día",
  "daily.streak": "Racha: {n} 🔥",
  "daily.done": "¡Completado hoy!",
  "hint.swipe": "Desliza para espantarlas",
  "hint.stars": "⭐⭐⭐ en {a}s · ⭐⭐ en {b}s",
  "hint.best": "Tu récord: {t}s",
  "tip.nervous": "Algunas se mueven: ¡atrápalas!",
  "tip.fat": "Las gordas aguantan: dos pasadas",
  "tip.decoy": "¡No toques las palomas blancas! (+3s)",
  "tip.golden": "Las doradas restan tiempo (-1.5s)",
  "tip.daily": "Reto de hoy: ¡el mismo para todos!",
  "done.title": "¡Nivel completado!",
  "done.best": "¡récord!",
  "done.combo": "Mejor combo: x{n}",
  "done.perfect": "¡Sin tocar palomas blancas!",
  "btn.next": "Siguiente ▶",
  "btn.retry": "Mejorar ↻",
  "btn.again": "Repetir ↻",
  "btn.map": "Mapa",
  "btn.copied": "¡Copiado!",
  "btn.close": "Cerrar",
  "aria.back": "Volver al mapa",
  "aria.mute": "Silenciar sonido",
  "aria.unmute": "Activar sonido",
  "aria.settings": "Ajustes",
  "aria.achievements": "Logros",
  "settings.title": "Ajustes",
  "settings.music": "Música",
  "settings.sfx": "Efectos",
  "settings.vibration": "Vibración",
  "settings.language": "Idioma",
  "settings.reset": "Borrar progreso",
  "settings.sure": "¿Seguro? Toca otra vez",
  "on": "SÍ",
  "off": "NO",
  "ach.title": "Logros",
  "ach.first.name": "Primer vuelo",
  "ach.first.desc": "Completa tu primer nivel",
  "ach.combo10.name": "Aleteo en cadena",
  "ach.combo10.desc": "Consigue un combo x10",
  "ach.perfect.name": "Mano suave",
  "ach.perfect.desc": "3 estrellas sin tocar una paloma blanca",
  "ach.world.name": "Dueño del barrio",
  "ach.world.desc": "Completa los 4 niveles de un mundo",
  "ach.stars.name": "Coleccionista",
  "ach.stars.desc": "Consigue 20 estrellas en total",
  "ach.streak3.name": "Constante",
  "ach.streak3.desc": "Racha de 3 días en el reto diario",
  "ach.unlocked": "¡Logro desbloqueado!",
  "share.text": "🐦 Espanté {n} palomas en {t}s {stars} ¿Me ganas?",
  "share.daily": "🐦 Coo-Down #{d}: {n} palomas en {t}s {stars} ¿Me ganas?",
  "share.manual": "Copia el enlace:",
  "btn.challenge": "⚔️ Retar a un amigo",
  "btn.rematch": "⚔️ Devolver el reto",
  "btn.image": "Imagen",
  "btn.saved": "¡Guardada!",
  "vs.target": "⚔️ Te retan: baja de {t}s",
  "vs.win": "¡Ganaste el reto por {d}s!",
  "vs.lose": "Te faltaron {d}s para ganar",
  "vs.tie": "¡Empate exacto!",
  "daily.tomorrow": "Mañana, un reto nuevo",
};

const en: Dict = {
  "app.title": "Scare the Pigeons",
  "menu.sub": "Swipe over the pigeons. The faster you are, the more stars!",
  "world.cables": "Power lines",
  "world.tejados": "Rooftops",
  "world.balcones": "Balconies",
  "level.n": "Level {n}",
  "daily.title": "Daily challenge",
  "daily.sub": "A new level every day",
  "daily.streak": "Streak: {n} 🔥",
  "daily.done": "Done today!",
  "hint.swipe": "Swipe to scare them",
  "hint.stars": "⭐⭐⭐ in {a}s · ⭐⭐ in {b}s",
  "hint.best": "Your best: {t}s",
  "tip.nervous": "Some of them move: catch them!",
  "tip.fat": "Fat ones need two swipes",
  "tip.decoy": "Don't touch the white doves! (+3s)",
  "tip.golden": "Golden ones take time off (-1.5s)",
  "tip.daily": "Today's challenge: the same for everyone!",
  "done.title": "Level complete!",
  "done.best": "new best!",
  "done.combo": "Best combo: x{n}",
  "done.perfect": "Without touching a white dove!",
  "btn.next": "Next ▶",
  "btn.retry": "Improve ↻",
  "btn.again": "Play again ↻",
  "btn.map": "Map",
  "btn.copied": "Copied!",
  "btn.close": "Close",
  "aria.back": "Back to the map",
  "aria.mute": "Mute sound",
  "aria.unmute": "Unmute sound",
  "aria.settings": "Settings",
  "aria.achievements": "Achievements",
  "settings.title": "Settings",
  "settings.music": "Music",
  "settings.sfx": "Effects",
  "settings.vibration": "Vibration",
  "settings.language": "Language",
  "settings.reset": "Reset progress",
  "settings.sure": "Sure? Tap again",
  "on": "ON",
  "off": "OFF",
  "ach.title": "Achievements",
  "ach.first.name": "First flight",
  "ach.first.desc": "Complete your first level",
  "ach.combo10.name": "Wing chain",
  "ach.combo10.desc": "Reach an x10 combo",
  "ach.perfect.name": "Soft touch",
  "ach.perfect.desc": "3 stars without touching a white dove",
  "ach.world.name": "King of the block",
  "ach.world.desc": "Complete all 4 levels of a world",
  "ach.stars.name": "Collector",
  "ach.stars.desc": "Earn 20 stars in total",
  "ach.streak3.name": "Steady",
  "ach.streak3.desc": "A 3-day streak in the daily challenge",
  "ach.unlocked": "Achievement unlocked!",
  "share.text": "🐦 I scared {n} pigeons in {t}s {stars} Can you beat me?",
  "share.daily": "🐦 Coo-Down #{d}: {n} pigeons in {t}s {stars} Can you beat me?",
  "share.manual": "Copy the link:",
  "btn.challenge": "⚔️ Challenge a friend",
  "btn.rematch": "⚔️ Challenge back",
  "btn.image": "Image",
  "btn.saved": "Saved!",
  "vs.target": "⚔️ Challenge: beat {t}s",
  "vs.win": "You won by {d}s!",
  "vs.lose": "{d}s short of winning",
  "vs.tie": "Dead heat!",
  "daily.tomorrow": "A new challenge tomorrow",
};

export const DICTS: Record<Lang, Dict> = { es, en };

export function detectLang(): Lang {
  const nav = typeof navigator !== "undefined" ? navigator.language : "es";
  return nav.toLowerCase().startsWith("es") ? "es" : "en";
}

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let text = DICTS[lang][key] ?? DICTS.es[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  return text;
}

/** For non-React code. */
export function tr(key: string, vars?: Record<string, string | number>): string {
  return translate(getSettings().lang, key, vars);
}

export function useT() {
  const s = useSyncExternalStore(subscribeSettings, getSettings, getSettings);
  return (key: string, vars?: Record<string, string | number>) => translate(s.lang, key, vars);
}
