# Prueba visual de Gesture Wand V6 en Android

Esta guía corresponde a la rama `release/android-v6`. La versión V5.2 de `main` no se modifica.

## Qué hace esta primera integración

- Captura un fotograma de referencia del entorno sin la varita.
- Compara la imagen de cámara actual con ese fondo usando diferencia de luminancia y color; no depende de un color específico de la varita.
- Agrupa regiones conectadas y busca el componente con forma alargada.
- Estima los dos extremos geométricos A/B mediante el eje principal.
- Dibuja la caja, el eje, los marcadores A/B y un porcentaje de confianza.

**Límite conocido:** A y B son extremos estimados del objeto alargado. Esta versión no identifica todavía la punta física exacta, no distingue de forma fiable dos objetos cruzados y puede verse afectada por sombras, movimiento del fondo, reflejos o poca luz.

## Preparación de la escena

1. Usa la cámara frontal en un lugar bien iluminado.
2. Apoya el teléfono de forma estable y deja visible toda la varita.
3. Evita que personas, pantallas u objetos se muevan detrás de la varita.
4. Mantén la varita fuera del encuadre al capturar el fondo.
5. Después coloca la varita en el encuadre, separada visualmente del fondo.

## Secuencia de prueba

1. Abre Gesture Wand V6 en Android y concede permiso de cámara.
2. En el menú Cámara, pulsa **Capturar fondo** con la varita fuera de la imagen.
3. Coloca la varita en el encuadre y pulsa **Aprender objeto**.
4. Si la forma se valida, la aplicación mostrará el contorno, el eje, A/B y la confianza.
5. Selecciona Punta A y luego Punta B para comprobar que el marcador activo cambia.
6. Mueve la varita lentamente y comprueba que el marcador acompaña el movimiento.
7. Saca la varita del encuadre: la aplicación debe borrar la detección y mostrar el aviso de objeto no detectado.

## Si no detecta

- Vuelve a capturar el fondo con la varita completamente fuera de escena.
- Evita cambios de iluminación entre la captura y la detección.
- Prueba una varita delgada, alargada y con contraste respecto al fondo.
- Reduce reflejos y sombras fuertes.
- Si aparece una detección inestable, no continúes a calibración: primero ajusta la escena.

## Instalación de prueba

El workflow **Gesture Wand Android debug APK** está configurado para generar un APK de depuración y publicarlo como artefacto de GitHub Actions. Cuando la ejecución termine correctamente:

1. Abre la pestaña Actions del repositorio.
2. Entra en la ejecución más reciente de **Gesture Wand Android debug APK**.
3. Descarga el artefacto `gesture-wand-v6-debug-apk`.
4. Extrae `app-debug.apk) e instálalo en el teléfono Android. Android puede pedir autorización para instalar desde esa fuente.

Un APK debug sirve para pruebas internas, no es una versión firmada de producción para Google Play.
