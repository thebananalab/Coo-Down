# Publicar en itch.io: qué poner en cada campo

Unos 15 minutos. Los nombres de los campos pueden variar un poco.

1. Crea la cuenta en https://itch.io/register y confirma el correo.
2. Ve a https://itch.io/game/new y rellena:

| Campo | Valor |
|---|---|
| Title | `Coo-Down` |
| Project URL | `coo-down` |
| Short description | `Swipe to scare every pigeon off the wire. Don't touch the white doves!` |
| Classification | Games |
| Kind of project | **HTML** |
| Release status | Released |
| Pricing | No payments (o "$0 or donate" si quieres aceptar propinas) |
| Uploads | `coo-down-itch.zip` y marca **This file will be played in the browser** |
| Embed options | Embed in page, **450 × 800** |
| Frame options | Activa **Mobile friendly** (orientación Portrait) y **Fullscreen button**. Scrollbars, desactivado |
| Genre | Action |
| Tags | `arcade`, `pixel-art`, `mobile`, `casual`, `cute`, `animals`, `short`, `high-score`, `touch-friendly` |
| AI generation disclosure | **Yes** → Graphics y Code (los fondos y el aleteo se hicieron con IA y el código se escribió con Claude). Si los sprites de las palomas también, queda incluido en Graphics |
| Cover image | `media/itch/cover.png` |
| Screenshots | `media/itch/shot-1…4.png`, en ese orden |
| Community | Comments |
| Visibility | **Draft** primero; Public cuando lo hayas probado |

3. Descripción (pégala entera):

> **How fast can you scare every pigeon off the wire?**
>
> Drag your finger (or hold the mouse button) across cables, rooftops and balconies and send the whole flock flying before the clock beats you.
>
> - Some pigeons hop around. Catch them.
> - Fat ones need two swipes.
> - Golden ones take time off.
> - Leave the white doves alone: each touch costs you 3 seconds.
>
> 12 levels, a daily challenge that's the same for everyone, and a link to challenge a friend to beat your time. Free, no account, no ads. English and Spanish. Works on phone and desktop.
>
> ---
>
> **¿Cuánto tardas en espantar a todas las palomas?** Desliza el dedo por cables, tejados y balcones. 12 niveles, un reto diario igual para todos y un enlace para retar a tus amigos. Gratis, en español e inglés, en móvil y ordenador.

4. Guarda y abre la página en el ordenador **y en el móvil**: que cargue, que suene y que «Retar a un amigo» funcione.
5. Cambia Visibility a **Public** y guarda.

## Actualizaciones automáticas

`.github/workflows/deploy-itch.yml` sube el juego a itch.io con cada cambio en `main`. Se configura una vez:

1. En https://itch.io/user/settings/api-keys genera una clave y cópiala.
2. En GitHub, Settings → Secrets and variables → Actions:
   - pestaña **Secrets**: `BUTLER_API_KEY` = la clave;
   - pestaña **Variables**: `ITCH_TARGET` = `usuario/coo-down`, tal como sale en `https://usuario.itch.io/coo-down`.
3. En Actions → **Deploy to itch.io** → Run workflow.
4. En itch.io, Edit game: aparecerá un archivo nuevo en el canal `html5`. Marca en él **This file will be played in the browser**, borra el zip que subiste a mano y guarda.

A mano, sin nada de esto: `bun run build:itch` y sube `coo-down-itch.zip` en lugar del anterior.
