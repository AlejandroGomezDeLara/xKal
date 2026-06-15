# xKal Pro

App de seguimiento de calorías, proteínas, peso, pasos y entrenamientos.

## Desarrollo

1. Instala dependencias con `npm install`.
2. Arranca la app con `npm run dev`.
3. Genera producción con `npm run build`.

## Instalación móvil

La app queda preparada como PWA y también para empaquetado nativo con Capacitor.

1. Ejecuta `npm install`.
2. Sincroniza los assets web con `npm run build:mobile`.
3. Crea los proyectos nativos una vez con `npm run cap:add:android` y `npm run cap:add:ios`.
4. Abre Android Studio con `npm run cap:android`.
5. Abre Xcode con `npm run cap:ios`.

## Datos

- Los productos, recetas, ejercicios y rutinas siguen viniendo predefinidos.
- El progreso semanal y mensual ya no usa histórico falso: se calcula a partir de tus registros reales guardados en el dispositivo.
