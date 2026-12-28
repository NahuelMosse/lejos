# Lejos

Landing de Lejos, un hotel **ficticio** de nueve habitaciones en la estepa de Santa Cruz, a 110 km de El Calafate. El nombre está parado en el horizonte y el viento lo inclina. Elegís el mes y la hora, y cambian la luz, la temperatura, el viento y el precio. El mismo horizonte sigue por las habitaciones, la mesa, las salidas y la ruta hasta la reserva.

Publicada en https://nahuelmosse.github.io/lejos/.

Es HTML, CSS y JavaScript sin build, en `site/`. La portada se dibuja en un canvas. Con movimiento reducido los lugares cambian sin animación. Todas las rutas son relativas, así que funciona bajo el subpath de GitHub Pages.

## Qué es real y qué no

- El hotel, las habitaciones y los precios son inventados. El formulario no manda ni guarda nada, y lo dice.
- Las fotos están generadas con IA. Las personas que aparecen no existen.

Las tipografías son Big Shoulders y Mona Sans, con licencia SIL Open Font License (`site/assets/fonts/*-OFL.txt`).

## Tests

```sh
npm install
npx playwright install chromium
npx playwright test
```

Levantan la página con `apps/e2e/serve.mjs`, en la raíz y bajo `/lejos/`. Con `APP_URL` corren contra otra dirección.
