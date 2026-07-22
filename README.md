# VIGILIA — Mentes que no duermen

Sitio web narrativo de una agencia **ficticia** de agentes de IA con sede en Ciudad de Panamá.
Pieza conceptual: la marca, las métricas y los testimonios son inventados para la demostración.

**En vivo:** https://alebrito124356.github.io/vigilia/

## La idea

La historia transcurre en una sola noche. El reloj de la esquina arranca a las **23:47** y
llega al amanecer (**06:12**) conforme se hace scroll: cada acto ocurre más profundo en la
madrugada, hasta que sale el sol sobre el Canal.

## Construido con

- HTML, CSS y JavaScript sin framework
- **Three.js** — campo de partículas 3D que reacciona al cursor y a la velocidad de scroll
- **GSAP + ScrollTrigger** — narrativa por scroll, escenas fijas, contadores
- **Lenis** — desplazamiento suave
- Tipografías Fraunces, Instrument Sans e IBM Plex Mono (alojadas localmente)
- Video e imagen generados con IA, integrados sin alterar su color original

Todas las dependencias van incluidas: el sitio funciona sin conexión y sin CDNs.

## Uso

Es estático. Basta con servir la carpeta:

```bash
python -m http.server 8000
```
