# Gesture Wand V6 — implementación y criterios de aceptación

## Estado
Esta rama inicia el trabajo de V6 sin modificar `main` ni reemplazar V5.2.
V6 todavía no es una versión compilada ni validada en un teléfono real.

## Auditoría de V5.2
- El aprendizaje del objeto guarda estado y medidas prefijadas; no entrena un modelo visual real.
- La detección por contraste/bordes produce una caja aproximada, no una segmentación fiable de la varita.
- La estimación de extremos usa la geometría de la caja y presupone alineaciones sencillas; no localiza dos puntas de forma robusta.
- La calibración afín necesita comprobar error residual y rechazar capturas deficientes.
- Los sensores están disponibles en la interfaz, pero deben integrarse en el filtrado/gestos y comprobarse en dispositivos reales.

## Objetivo de V6
Convertir el prototipo en una aplicación Android instalable, con una experiencia guiada y verificable. No declarar una función como lista hasta que supere sus pruebas.

## Arquitectura propuesta
1. **Interfaz y flujo:** estados explícitos para permisos, cámara, aprendizaje, selección de punta, calibración, sensores, prueba y perfil.
2. **Visión:** separar captura, preprocesamiento, detección/seguimiento y estimación de confianza. Evitar depender del color del objeto. Evaluar un modelo ligero de segmentación/detección ejecutable en el dispositivo; documentar licencia, tamaño y rendimiento antes de incorporarlo.
3. **Dos puntas:** estimar eje y extremos del objeto detectado; mantener identidad de punta A/B temporalmente estable y mostrar confianza. Si la confianza cae, congelar el puntero y pedir reposicionamiento.
4. **Calibración:** capturar 5, 9 o 13 puntos; validar cobertura de pantalla, estabilidad y error de reproyección. Rechazar y repetir cuando el error exceda el umbral configurado.
5. **Puntero:** filtro temporal configurable, suavizado y control de latencia; transformación calibrada de coordenadas de cámara a coordenadas de pantalla.
6. **Sensores y gestos:** permisos y disponibilidad comprobados; calibración de orientación; gestos configurables con umbrales, histéresis y prevención de activaciones accidentales.
7. **Accesibilidad y escritura:** modo de selección, teclado en pantalla, trazado/firma y confirmación visual. La app no debe prometer controlar otras aplicaciones Android sin una API/permiso del sistema compatible.
8. **Persistencia:** perfiles locales versionados, exportación/importación voluntaria y migración segura desde perfiles anteriores.
9. **Android:** empaquetado con Capacitor (o alternativa nativa si las pruebas de cámara/sensores lo requieren), icono, splash, permisos mínimos, firma AAB y checklist de publicación.

## Secuencia de entrega
- **V6.0 — base Android:** estructura de proyecto, permisos, cámara y sensores con diagnóstico.
- **V6.1 — seguimiento:** detección/segmentación y seguimiento estable del objeto y sus dos extremos.
- **V6.2 — calibración:** 5/9/13 puntos, medición del error y guardado de perfil.
- **V6.3 — interacción:** puntero, selección, teclado y trazado.
- **V6.4 — robustez:** pruebas de iluminación, fondos, movimientos, rendimiento y recuperación de errores.
- **Release candidate:** AAB firmado, política de privacidad, ficha de Play Store, pruebas internas y revisión de requisitos vigentes.

## Criterios mínimos de aceptación
- No avanzar al siguiente paso del asistente hasta verificar el actual.
- Cámara y sensores muestran estado real, no solo un indicador visual.
- La detección no depende de que la varita tenga un color concreto.
- Las puntas A/B no intercambian identidad durante el movimiento normal.
- La calibración informa el error y rechaza resultados inestables.
- El puntero se detiene de forma segura cuando se pierde el seguimiento.
- El perfil sobrevive al cierre/reinicio y valida su versión.
- Pruebas documentadas en al menos dos dispositivos Android antes de etiquetar una versión como estable.

## Riesgos y decisiones pendientes
- Seleccionar y probar el modelo de visión y sus licencias.
- Definir la longitud, grosor y geometría admitidos de la varita.
- Confirmar la versión de Android mínima y los dispositivos objetivo.
- Determinar si el uso final es dentro de Gesture Wand o mediante integración de accesibilidad del sistema.
- Medir rendimiento y consumo en el teléfono objetivo.

## Regla de publicación
No subir V6 a `main` ni presentarla como lista para Play Store hasta completar pruebas, revisión de permisos/privacidad y compilación firmada.
