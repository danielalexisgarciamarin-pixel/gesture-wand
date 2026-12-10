# Gesture Wand V7.1 — Auditoría correctiva y especificación técnica

**Base auditada:** `release/android-v6`  
**Rama de trabajo:** `feature/v7.1-precision-calibration`  
**Alcance:** calibración guiada de precisión y selección dentro de la aplicación.  
**Regla de seguridad:** no modificar `main`; conservar V6 instalable y funcional. V7.1 tendrá identificador Android propio durante desarrollo y no sustituirá V6.

## 1. Dictamen de auditoría del código existente

La revisión estática de `index.html`, `src/vision/tracker.js` y `src/interaction/controller.js` confirma que existe un flujo de calibración y un controlador de interacción, pero todavía no existe evidencia de precisión validada en dispositivo.

### Hallazgos críticos

1. **Captura automática por estabilidad, no por alineación.** `processGuidedCalibration()` acepta el punto tras 520 ms con movimiento inferior a 0.009. No verifica que la punta transformada coincida con el objetivo visual.
2. **Sin validación independiente.** `finishCalibration()` ajusta una transformación afín y la guarda sin medir error en puntos que no participaron en el ajuste.
3. **Muestras únicas y sensibles al ruido.** Cada objetivo se captura desde una sola coordenada suavizada. No hay ventana de muestras, mediana, rechazo de valores atípicos ni calidad por punto.
4. **Pérdida de seguimiento incompleta durante calibración.** La rama `tracking-lost` notifica al controlador de clic, pero la calibración no tiene un manejador propio que invalide inmediatamente la estabilidad acumulada.
5. **Umbral de confianza bajo para una operación crítica.** El mínimo actual de 0.22 sirve como filtro preliminar, no como garantía de calidad de calibración.
6. **Éxito prematuro.** La interfaz anuncia que la calibración terminó correctamente si se pudo resolver la matriz, incluso si el ajuste es inexacto o extrapola mal en bordes.
7. **Geometría de captura y pantalla no está suficientemente protegida.** Deben verificarse explícitamente la orientación, espejo de cámara, dimensiones del viewport, safe areas y consistencia de coordenadas entre cámara, objetivo y puntero.
8. **Ajuste numérico vulnerable.** La solución de mínimos cuadrados usa ecuaciones normales; puede amplificar errores cuando las muestras están mal distribuidas o son casi colineales.
9. **Interacción V7 sin pruebas de comportamiento.** El controlador usa un umbral fijo de confianza, permanencia y gesto; debe probarse que no genere doble clic, clic accidental ni activación tras pérdida de tracking.
10. **Versionado visual inconsistente.** Hay textos V5.2/V6.0 dentro de una interfaz con controles V7.1; limpiar etiquetas y mantener un único número de versión.

### Hallazgos funcionales adicionales

- El rastreador obtiene la máscara mediante diferencia respecto al fondo, no por color. Cambios de iluminación, sombras, movimiento del fondo y autoexposición pueden degradar la detección.
- Los extremos A/B se estiman mediante el eje principal (PCA); no son reconocimiento semántico de puntas. El usuario debe poder confirmar/cambiar el extremo activo.
- Los sensores se muestran, pero no forman parte efectiva del cálculo de puntero o de la estabilización.
- La grabación de gestos almacena muestras, pero no implementa todavía un clasificador robusto que reconozca y ejecute gestos personalizados.
- Los controles de demostración generan eventos internos; no equivalen a control global del teléfono. El alcance V7.1 sigue limitado a elementos habilitados dentro de Gesture Wand.

## 2. Objetivo de V7.1

Entregar una calibración guiada que solo guarde un perfil cuando se cumplan simultáneamente:
- cámara y rastreo válidos;
- objeto aprendido y punta confirmada;
- muestras suficientes y estables por objetivo;
- alineación dentro de tolerancia después de una transformación provisional;
- ajuste numéricamente válido;
- error medido en puntos de validación independientes dentro de umbrales;
- confirmación explícita del usuario cuando la calidad sea aceptable.

Si cualquier condición falla, no guardar la matriz nueva. Conservar la última calibración válida y explicar qué hito falló.

## 3. Flujo dirigido por hitos

### Hito 0 — Preparación
**Acciones:** comprobar cámara activa, dimensiones de vídeo, fondo capturado, objeto detectado, punta A/B seleccionada, calidad de seguimiento y espacio suficiente en pantalla.

**Aprobación:**
- cámara lista y dimensiones mayores que cero;
- al menos 2 segundos de tracking continuo;
- confianza mediana inicial >= 0.60 (umbral inicial de ingeniería, a ajustar con datos);
- sin pérdida de tracking durante la ventana de preparación;
- objetivo y puntero usan el mismo sistema de coordenadas del viewport.

**Rechazo:** mostrar instrucciones de iluminación/fondo/distancia y no iniciar la secuencia.

### Hito 1 — Referencia y transformación provisional
Capturar puntos iniciales espacialmente separados para estimar una transformación provisional. No declarar éxito ni guardar perfil en esta fase.

**Aprobación:** matriz no singular, condición numérica dentro del límite configurado y distribución espacial suficiente de muestras.

### Hito 2 — Alineación dirigida por objetivo
Mostrar un único objetivo grande, instrucciones cortas y dirección de corrección. Una vez disponible la transformación provisional, comparar el puntero proyectado con el centro del objetivo.

**Aprobación por objetivo:**
- distancia proyectada al objetivo <= 0.025 de la diagonal normalizada de pantalla como tolerancia inicial;
- confianza >= 0.60;
- estabilidad continua durante 450–650 ms;
- sin evento de pérdida de tracking;
- el objetivo no avanza hasta completar la captura válida.

La tolerancia y la confianza son valores iniciales de diseño, no resultados medidos. Deben ajustarse tras pruebas reales.

### Hito 3 — Captura robusta
Por objetivo, recopilar una ventana de 8–15 muestras válidas durante el periodo estable. Usar mediana o estimador robusto; descartar muestras con salto, baja confianza o pérdida de seguimiento. Mostrar un indicador de calidad y permitir reintento manual.

**Aprobación:** cantidad mínima de muestras válidas alcanzada y dispersión dentro del límite.

### Hito 4 — Ajuste geométrico
Calcular la transformación usando un método numéricamente estable (QR/SVD o equivalente robusto), validar rango, determinante/condición y residuos. No usar la matriz si el ajuste está mal condicionado.

**Aprobación:** transformación finita, no singular, con distribución de muestras suficiente y sin residuo excesivo.

### Hito 5 — Validación independiente
Usar objetivos de validación que no participaron en el ajuste. Medir error medio, percentil 95 y error máximo; comprobar centro, bordes y esquinas. No reutilizar los mismos puntos de entrenamiento como prueba de precisión.

**Umbrales iniciales propuestos:**
- error medio <= 0.025 de diagonal de pantalla;
- percentil 95 <= 0.04;
- error máximo <= 0.05;
- ningún cuadrante sin validación.

Son criterios de salida propuestos, no prestaciones ya demostradas. Deben calibrarse con datos de dispositivos reales.

### Hito 6 — Aprobación y persistencia
Mostrar resumen de calidad y permitir aceptar. Solo entonces persistir matriz, versión del algoritmo, resolución, orientación, punta seleccionada, parámetros y métricas. Si falla, descartar el candidato y conservar la calibración anterior.

## 4. Diseño técnico propuesto

Extraer lógica pura de calibración desde `index.html` a módulos probables:

- `src/calibration/targets.js`: generación de objetivos y conjunto separado de validación.
- `src/calibration/sampling.js`: ventana de muestras, estabilidad, confianza, mediana y rechazo de outliers.
- `src/calibration/fit.js`: ajuste afín robusto y comprobaciones numéricas.
- `src/calibration/validation.js`: error normalizado, percentil 95, máximo y cobertura espacial.
- `src/calibration/session.js`: máquina de estados por hitos, reintentos, cancelación y rollback.
- `src/interaction/controller.js`: conservar ámbito in-app; resetear dwell/gesto ante pérdida de tracking, cambio de objetivo, pausa o baja confianza.

### Contrato de datos

Cada muestra debe contener:
`{ raw:{x,y}, projected:{x,y}|null, confidence, timestamp, targetId, trackingEpoch }`

Cada perfil calibrado debe guardar:
`{ schemaVersion, algorithmVersion, matrix, camera:{width,height,orientation,mirrored}, viewport:{width,height,dpr}, selectedTip, thresholds, metrics, createdAt }`

Invalidar la calibración si cambia la resolución/orientación de forma incompatible o si faltan campos/versiones. Nunca confiar en una matriz vieja sin validación estructural.

## 5. Plan de pruebas automatizadas

Usar `node:test` (ya disponible en `package.json`) y pruebas puras sin cámara:

### Geometría y ajuste
- identidad: puntos de entrada y salida coincidentes;
- escala, traslación, rotación y cizalla conocidas;
- ruido gaussiano reproducible;
- outliers aislados;
- muestras duplicadas/colineales;
- menos de tres puntos;
- NaN, Infinity y coordenadas fuera de rango;
- matriz singular o mal condicionada;
- error calculado en puntos independientes.

### Muestreo y estabilidad
- estabilidad sostenida dentro de tolerancia;
- movimiento que reinicia temporizador;
- baja confianza reinicia ventana;
- tracking perdido invalida ventana;
- no capturar dos veces el mismo objetivo;
- cantidad insuficiente de muestras;
- mediana robusta frente a outlier.

### Máquina de hitos
- no pasar de hito si falla la condición;
- cancelación en cualquier fase;
- reintento sin mezclar muestras anteriores;
- rollback conserva la calibración válida anterior;
- guardar solo después de validación y aprobación;
- perfil incompatible con viewport/orientación se marca para recalibrar.

### Interacción
- no clic con controlador pausado;
- no clic fuera de `data-gw-clickable`;
- no clic con confianza baja;
- reset en tracking-lost;
- debounce evita doble clic;
- cambio de modo reinicia temporizadores;
- dwell y gesto no disparan dos acciones para el mismo movimiento.

## 6. Pruebas manuales en dispositivo

Dispositivo de referencia inicial: Motorola moto g86 5G. Registrar versión Android, resolución real, orientación, luz, distancia, tipo de varita y versión de APK.

Casos:
1. fondo fijo y luz estable;
2. luz variable y sombras;
3. fondo con movimiento;
4. varita inclinada y rotada;
5. pérdida/reentrada del objeto;
6. cambio de orientación;
7. uso continuo de 5 minutos y 15 minutos;
8. selección por permanencia y por gesto;
9. clic accidental al cruzar objetivos;
10. repetición de calibración y recuperación de perfil anterior.

Registrar FPS, latencia punta-puntero, jitter, tasa de tracking perdido, error por objetivo, falsos clics, consumo y temperatura. No declarar rendimiento hasta obtener mediciones.

## 7. Puertas de aprobación para liberar V7.1

- **G1 Código:** lint/sintaxis y pruebas unitarias pasan.
- **G2 Geometría:** casos de ajuste y validación pasan; matrices inválidas se rechazan.
- **G3 Flujo:** todos los hitos y rollback pasan en pruebas automatizadas.
- **G4 Interacción:** pruebas de dwell/gesto y tracking-lost pasan.
- **G5 Android:** APK instala en paralelo a V6, permisos cámara correctos y no hay pantalla negra.
- **G6 Dispositivo:** calibración real repetible y métricas registradas en moto g86 5G.
- **G7 Release:** solo liberar si G1–G6 están aprobados. Un build exitoso de CI no sustituye G6.

## 8. Orden de implementación

1. Crear módulo puro de muestreo/ajuste/validación y pruebas.
2. Implementar máquina de hitos y rollback.
3. Integrar la interfaz guiada con feedback de alineación y calidad.
4. Endurecer controlador de interacción y reinicios por tracking perdido.
5. Corregir versionado visual y metadatos de perfil.
6. Ejecutar CI, generar APK paralelo y validar en dispositivo.
7. Publicar informe con métricas y evidencias; no etiquetar calibración como aprobada antes de G7.

## 9. Estado de esta auditoría

Esta especificación documenta hallazgos confirmados por lectura estática del código. No afirma que las correcciones estén implementadas ni que existan resultados de pruebas de dispositivo. La calibración actual se considera **NO APROBADA para precisión** hasta que supere las puertas G1–G7.


## 10. Calibración de distancia pantalla-punta (ampliación aprobada)

La distancia física se define desde la superficie frontal de la pantalla hasta la punta activa de Gesture Wand. Se añade como dimensión independiente de la calibración XY.

### Niveles guiados
- 0 cm: punta en contacto suave con la superficie (referencia de plano).
- 5 cm, 10 cm, 20 cm y 50 cm: punta suspendida, sin tocar la pantalla.
- El usuario confirma cada distancia con una referencia física/regla; no se deduce la distancia a partir de la interfaz.

### Modelo óptico y límites
La cámara frontal monocular no entrega profundidad métrica directa. V7.1 construirá un perfil empírico por dispositivo, cámara, varita y punta seleccionada, relacionando la longitud aparente entre extremos A/B con distancias conocidas. Se capturan varias muestras por nivel, se usa mediana y se exige que la longitud aparente disminuya de forma monotónica al aumentar la distancia. La estimación solo se interpola dentro del rango medido; no se extrapola. Baja confianza, oclusión, cambio de varita/punta, orientación extrema o perfil no monotónico deben producir estado «distancia no fiable», nunca una cifra inventada.

La longitud aparente debe calcularse en píxeles corregidos por ancho/alto del frame, a partir de los extremos del mismo objeto. El modelo queda condicionado a mantener una orientación razonablemente consistente: la inclinación/foreshortening puede parecer un cambio de distancia. La siguiente evolución deberá añadir compensación de pose o solicitar repetir el nivel si cambia demasiado la orientación. El acelerómetro/giroscopio del teléfono no miden por sí solos la distancia de la varita.

### Acoplamiento con calibración XY
Cada nivel de distancia debe almacenar su propia transformación XY o un ajuste de compensación validado. El sistema no debe reutilizar ciegamente una matriz única a 0–50 cm. La interfaz debe mostrar nivel solicitado, distancia estimada, confianza y calidad. Si un nivel no se puede medir con fiabilidad, ese rango queda deshabilitado y se conserva el último perfil aprobado.

### Criterios de aceptación de distancia
- mínimo 5 muestras válidas por nivel; objetivo 8–15;
- confianza >= 0.60;
- referencias ordenadas y monotónicas;
- interpolación solo entre anclas capturadas;
- ninguna estimación fuera del rango calibrado;
- pruebas de inclinación, oclusión y cambio de iluminación en el teléfono real;
- informar error medido por distancia antes de aprobar el perfil.

**Estado:** se añaden primitivas matemáticas y pruebas automatizadas para perfil empírico/interpolación. La integración de la secuencia visual por distancia y su validación física en el Motorola siguen pendientes; esta ampliación no se considera probada en hardware.


## 11. Laboratorio de interacción V7.1

La pantalla de laboratorio permite validar objetivos de selección dentro de la app:
- Abrir/cerrar el menú y ejecutar acciones de demostración.
- Subir/bajar un volumen visual simulado (0–15), sin modificar el volumen Android.
- Introducir dígitos 0–9, borrar y simular inicio/finalización de llamada sin telefonía real.
- Todos los controles del laboratorio están marcados como objetivos seleccionables por el controlador V7 (clic por gesto y/o permanencia).

La versión Android de prueba se genera en un workflow separado de esta rama. El APK debe verificarse en CI y en un dispositivo físico antes de considerarse listo. La compilación debug no está firmada para distribución de Play Store.
