# SuarezSat

Web pública del proyecto CanSat del IES Padre Suárez de Granada. GitHub Pages publica la raíz de la rama `main` en [www.suarezsat.es](https://www.suarezsat.es/). El panel de Avances y su API se mantienen por separado en `cloudflare`.

Para una vista previa local, ejecuta `python -m http.server 8080 --bind 127.0.0.1` en esta carpeta y abre [la portada local](http://127.0.0.1:8080/). El visor y los subtítulos necesitan un servidor HTTP.

## Actualizar el sitio

- Edita los HTML directamente. Las secciones comparten `assets/css/main.css` y `assets/js/main.js`. Si cambias la navegación, actualiza también la página 404 y el pie de página. Añade a `sitemap.xml` las secciones públicas que deban indexarse.
- Actualiza en `crowdfunding.html` el importe, la barra de progreso, su etiqueta accesible y el porcentaje. La cifra se mantiene manualmente.
- Los niveles de patrocinio aparecen en `sponsors.html`, `crowdfunding.html` y en la ficha de presentación. El formulario reconoce esos importes en `assets/js/main.js`.
- El acceso de patrocinadores se conserva durante la sesión del navegador. Los recursos de GitHub Pages son públicos. Guarda cualquier documentación confidencial en un servicio con autorización en el servidor.
- La bitácora usa la dirección pública de `assets/js/avances-config.js`. Consulta la documentación de `cloudflare` para el panel. Mantén fuera de este repositorio las credenciales de los servicios.
- Distingue los ensayos del equipo de las hipótesis de diseño. La demostración de Spark en la portada y en `spark.html` usa una escena ilustrativa y un mapa esquemático. Conserva la etiqueta de simulación al modificarla.

## Visor del prototipo

El código editable es `tools/viewer.js`. Para generar la versión que se sirve al navegador, ejecuta desde la raíz con Node.js y npm instalados.

```sh
npm ci --prefix tools
npm run build --prefix tools
```

La presentación V12.8 R4 combina la estructura de ensayo y el conjunto de exposición de cuatro motores. La antena vertical, su soporte, las dos bridas y el cable coaxial corresponden al montaje R4. El despliegue usa el montaje sin hélices. La posición de los cables y los acabados del motor son ilustrativos.

Para regenerar esta revisión desde los originales del taller, ejecuta `python tools/preparar_r4.py` con las rutas del montaje en seco y del archivo de alzas, en ese orden. El programa comprueba que ambas fuentes corresponden a esta revisión. Conserva los archivos de fabricación y los originales fuera del repositorio público. La vista web entrega geometría al navegador para que pueda dibujarla.

Si cambia el diseño, revisa los nombres de las piezas, las dimensiones, los ejes, los sentidos de giro y la secuencia del liberador antes de adaptar el empaquetador. Actualiza también las vistas estáticas, las secuencias de giro y apertura, la ficha de patrocinio, la imagen para redes y la identificación de versión en las páginas. Comprueba el visor con ratón, teclado y gestos, en vertical y en horizontal, y verifica las vistas alternativas sin WebGL 2.

Las bibliotecas de visualización son Three.js y fflate. Las licencias se conservan en `assets/3d` y las de tipografía en `assets/fonts`.
