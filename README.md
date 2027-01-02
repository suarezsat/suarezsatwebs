# SuarezSat

Web pública del proyecto CanSat del IES Padre Suárez de Granada. GitHub Pages publica la raíz de la rama `main` en [www.suarezsat.es](https://www.suarezsat.es/). El panel de Avances y su API se mantienen por separado en `cloudflare`.

Para una vista previa local, ejecuta `python -m http.server 8080 --bind 127.0.0.1` en esta carpeta y abre [la portada local](http://127.0.0.1:8080/). El visor y los subtítulos necesitan un servidor HTTP.

## Actualizar el sitio

- Edita los HTML directamente. Las secciones comparten `assets/css/main.css` y `assets/js/main.js`. Si cambias la navegación, actualiza también la página 404 y el pie de página. Añade a `sitemap.xml` las secciones públicas que deban indexarse.
- Actualiza en `crowdfunding.html` el importe de la campaña en el atributo `value` de `progress` y la meta en `max`. La cifra se mantiene a mano. El navegador calcula la posición del dron, el porcentaje y el importe restante. Para la vista sin JavaScript, mantén al día también `--share`, el contenido de `progress` y las tres cantidades del pie de la figura. El presupuesto de componentes es una estimación independiente.
- Los niveles son acumulativos. Desde 10 € la Órbita Baja incluye el nombre en el banner de apoyo. Desde 50 € la Órbita Media suma el logotipo en todos los canales. Desde 100 € la Órbita Alta permite solicitar también la presencia del logotipo en el paracaídas y el dron. Las tres incluyen la newsletter.
- Mantén iguales los importes y condiciones de `sponsors.html#niveles`, `crowdfunding.html#niveles`, `presentacion/suarezsat-2027.pdf` y `assets/js/main.js`. Los enlaces de contacto pueden incluir un importe en el parámetro `nivel`. El formulario calcula la órbita vigente y permite cambiarlo antes de enviar.
- Añade al banner `crowdfunding.html#apoyo` el nombre acordado con cada colaborador, sin indicar el importe. La lista inicial contiene las nueve entidades reconocidas por el equipo, sin asignarles un nivel. Para la Órbita Media y la Alta, coordina también la presencia del logotipo en portada, patrocinadores, redes, vídeos, presentaciones y eventos.
- Las solicitudes de la newsletter se envían a través del formulario de contacto, por la casilla de suscripción o el motivo «Newsletter de patrocinadores». El equipo gestiona las altas, bajas y envíos desde su correo. Mantén las direcciones de suscripción fuera del repositorio público.
- El acceso de patrocinadores se conserva durante la sesión del navegador. Los recursos de GitHub Pages son públicos. Guarda cualquier documentación confidencial en un servicio con autorización en el servidor.
- Cada página pública tiene una imagen propia de 1200 × 630 píxeles para compartir el enlace. Las imágenes están en `assets/visual` con los nombres `social.jpg` para Inicio, `mision-r4.jpg` para Misión y `compartir-<página>.jpg` para las demás. Revisa también `og:image:alt` al sustituirlas.
- El simulador de `sponsors.html#marca` superpone el texto o la imagen en el navegador. El botón para guardar genera un JPG de 1600 × 1000 píxeles en el dispositivo. No subas el logotipo al formulario ni lo guardes en el navegador.
- La bitácora usa la dirección pública de `assets/js/avances-config.js`. Consulta la documentación de `cloudflare` para el panel. Mantén fuera de este repositorio las credenciales de los servicios.
- Distingue los ensayos del equipo de las hipótesis de diseño. La demostración de Spark en la portada y en `spark.html` usa una escena ilustrativa y un mapa esquemático. Conserva la etiqueta de simulación al modificarla.
- En `mission.html` las tres etapas del vuelo son una recreación con la R4. Al actualizar la geometría, sustituye también `descenso-r4.webp`, `apertura-r4.webp`, `lateral.webp` y las cuatro miniaturas `vista-*.webp` de la portada. En el lanzamiento y el descenso en paracaídas, el eje largo de la R4 queda vertical, con el mecanismo de liberación arriba y los brazos plegados. La configuración horizontal corresponde al vuelo con motores. La ampliación del anclaje en la primera etapa depende del encuadre. Para la vista previa al compartir Misión, actualiza el archivo `mision-r4.jpg` de 1.200 × 630 píxeles. Las tarjetas del equipo enlazan con el trabajo que presenta cada sección de la web.
- La vista de `mission.html#vuelo` usa `assets/visual/despegue-r4.webp` y `videos_multimedia/despegue-r4.mp4` (800 × 700, sin sonido). Es una recreación del despegue, el vuelo y el aterrizaje. Si cambia el montaje, sustituye ambos recursos y ajusta las fases del reproductor en `assets/js/vuelo.js`. Mantén aparte el vídeo de la prueba real.

## Visor del prototipo

El código editable está en `tools/viewer.js`, `tools/paracaidas.js` y `tools/bancos.js`. Para generar la versión que se sirve al navegador, ejecuta desde la raíz con Node.js y npm instalados.

```sh
npm ci --prefix tools
npm run build --prefix tools
```

La presentación V12.8 R4 combina la estructura de ensayo y el conjunto de exposición de cuatro motores. La antena vertical, su soporte, las dos bridas y el cable coaxial corresponden al montaje R4. El despliegue usa el montaje sin hélices. La posición de los cables y los acabados del motor son ilustrativos.

La vista `modelo.html#paracaidas` reutiliza la R4 plegada. `tools/paracaidas.js` crea la tela, las costuras y las cuerdas al entrar por primera vez en esa vista. Mantén el eje largo en vertical, el paracaídas centrado arriba y el mecanismo de liberación en el extremo superior. El amarre y el giro de 90° hasta la horizontal son una recreación. Comprueba los tres detalles, la pausa del giro y las siete vistas estáticas sin WebGL. Sin JavaScript se puede alternar entre las imágenes de vuelo y descenso. No añadas enlaces de descarga de los modelos.

Los enlaces `modelo.html#electronica` y `modelo.html#liberador` abren la electrónica y el conjunto de liberación. La segunda vista muestra el perno y el carro P22 sin las cubiertas. Reproduce más despacio el primer 28 % del despliegue. Su duración es ilustrativa. El control de posición de este detalle funciona de manera independiente del de apertura de los brazos.

El enlace de Misión cambia con la etapa seleccionada. Usa `#paracaidas` durante el descenso, `#plegado` al pasar a la posición horizontal y la vista de vuelo con los brazos abiertos al final. Actualiza la versión de `assets/js/vuelo.js` si modificas esa correspondencia.

Para regenerar esta revisión desde los originales del taller, ejecuta `python tools/preparar_r4.py` con las rutas del montaje en seco y del archivo de alzas, en ese orden. El programa comprueba que ambas fuentes corresponden a esta revisión. Conserva los archivos de fabricación y los originales fuera del repositorio público. La vista web entrega geometría al navegador para que pueda dibujarla.

Si cambia el diseño, revisa los nombres de las piezas, las dimensiones, los ejes, los sentidos de giro y la secuencia del liberador antes de adaptar el empaquetador. Actualiza también las vistas estáticas, el plano de líneas de la portada y la página de contacto, las secuencias de giro y apertura, la ficha de patrocinio, la imagen para redes y la identificación de versión en las páginas. Comprueba el visor con ratón, teclado y gestos, en vertical y en horizontal, y verifica las vistas alternativas sin WebGL 2.

Las bibliotecas de visualización son Three.js y fflate. Las licencias se conservan en `assets/3d` y las de tipografía en `assets/fonts`.

La sección `modelo.html#secuencia` reproduce una animación de 16,4 s sin audio, con rótulos en español. Al cambiar el montaje, sustituye `videos_multimedia/secuencia-r4.mp4` y `assets/visual/secuencia-r4.webp`. Ajusta las cuatro marcas `data-start` del HTML al inicio de cada plano. El vídeo se carga al reproducirlo. Desde el acceso de Multimedia, la geometría de la R4 se solicita al entrar en el visor o en los bancos.

## Bancos del taller

La sección `modelo.html#bancos` representa las bases B10 de giro, trípode, borde de mesa, doble cuerda y XYZ, además de las suspensiones oblicua y vertical de B11. Las láminas son renders del conjunto con la R4 en seco. Se puede cambiar de lámina aunque no funcione WebGL. El visor adicional se inicia al acercarse a esta sección, reutiliza la malla del dron y pide solo el banco seleccionado.

Para preparar las siete geometrías de exposición ejecuta `python tools/preparar_bancos.py <carpeta-CAD10> <carpeta-SuarezSat-B11-XYZ>`. Se importa cada banco sin el dron antiguo y se excluye la llave de bloqueo A75 en las vistas de giro libre. El programa comprueba las alturas de los pivotes de los B10. Al cambiar una revisión, verifica recorridos, grupos de piezas y puntos de anclaje en `tools/bancos.js`, sustituye las siete vistas en `assets/visual` y revisa los controles en `assets/js/bancos.js`. Ejecuta la misma compilación del visor con npm. El identificador de versión de `viewer.js` debe coincidir en `assets/js/launch.js` y `assets/js/bancos.js`. Si cambias estos módulos, actualiza sus versiones en `modelo.html`.

La animación de B10 ilustra los grados de libertad del diseño. En B11 se mueve la cámara alrededor del anclaje y del sistema de poleas. La reproducción de telemetría de Multimedia procede de otro ensayo.

## Bitácora, clasificación y vídeos

En las entradas de octubre y noviembre de 2026, `assets/js/avances.js` presenta una versión revisada de los textos mientras los originales no cambien en el panel. Si el equipo modifica el título o el cuerpo, la web da prioridad a esa edición. Los dos reproductores usan copias locales optimizadas con subtítulos. Los enlaces «Abrir vídeo» apuntan a los originales. Se omite en la galería una foto ajena al ensayo. El archivo sigue en el servicio de avances. Si la bitácora no responde, se conservan accesos directos a ambos ensayos en Multimedia.

La clasificación de la fase 1 de Samsung está en `avances.html#samsung`, además del diario dinámico. Al actualizarla, distingue cada fase de la clasificación final y comprueba la referencia en portada, equipo, patrocinadores y la ficha de patrocinio. Mantén la captura original de la clasificación. El diálogo amplía el resultado de SuarezSat en la esquina inferior derecha de esa misma captura. Si cambia la composición, revisa `.result-image` en la hoja de estilos, los textos alternativos y los mensajes en `assets/js/avances.js`.

Los tres destacados de multimedia.html#instagram se seleccionaron el 31 de diciembre de 2026 entre los reels publicados por @suarezsat_26 de septiembre a diciembre de 2026. El orden corresponde a las reproducciones acumuladas en la pestaña Reels de Instagram. No se guardan ni se muestran contadores. Al revisar los últimos cuatro meses, actualiza el periodo, los enlaces, las portadas, las fechas, los textos y los nombres accesibles. El reproductor oficial se carga al pulsar una portada. Sin JavaScript funcionan los enlaces directos.
