# Gestión de la galería por correo

Todas las obras viven en el mismo array `works` de
`public/galeria-obras/catalogo.json`, con identificador, código, imágenes y estado.
Las obras originales y las que llegan por correo se retiran del mismo modo. Para una selección pequeña no hace falta
exponer un panel público de administración ni abrir otro buzón: un evento de Gmail
de la cuenta receptora invoca el procesador y un solo commit de catálogo/imagen
hace que el Render existente publique la nueva versión.

## Uso

- `Añadir: Título del cuadro` en el asunto y **una** foto JPG, PNG o WebP adjunta.
- `Retirar: CM-011` en el asunto, sin adjuntos. El código aparece en la ficha.
- Enviar desde el correo público autorizado de Carmen a la cuenta receptora
  acordada. Para un alta puedes escribir dos o tres líneas de descripción en el
  cuerpo, sin saludo ni firma. Si no escribes nada, el asistente propone una
  lectura breve del título y de la foto. Aparece solo en «Sobre la obra». Se
  descartan firmas, enlaces, datos de contacto y texto citado.
- No hay aprobación manual para mensajes que cumplen todas las reglas. Un correo
  que no se autentica o cuyo contenido no es válido no cambia la web.
- Retirar oculta la ficha y conserva el registro y la imagen para poder recuperarla.
  No es un borrado permanente: una imagen ya publicada puede seguir siendo
  accesible por su URL o historial.

## Contrato del procesador

`extract-mime.py` recibe un JSON por stdin con `raw` (Gmail API raw),
`messageId` y `catalogue`; filtra las cabeceras, extrae solo el texto de obra de una alta y devuelve el
JSON para `cli.mjs`. Este exige remitente exacto y cabecera de autenticación
de Gmail con DKIM y DMARC verificados. Reencuadra dentro de un límite de tamaño sin
recortar, conserva las proporciones, corrige orientación y elimina metadatos de
la imagen. El resultado contiene el catálogo propuesto y, en un alta, el WebP.
No hay efectos de red, escritura del buzón ni despliegue en el procesador.
En el catálogo v2, el texto de Carmen válido tiene prioridad. Si no hay texto,
la tarea inspecciona el WebP y vuelve a correr el procesador con la descripción
propuesta, sin publicar la primera salida provisional. La descripción se guarda
como texto plano en la ficha. Las retiradas no usan el cuerpo.

La integración actualiza únicamente `public/galeria-obras/catalogo.json` y, al
añadir, `public/galeria-obras/<digest>.webp` en un mismo commit no forzado.
Ni el correo, ni credenciales, ni el identificador de Gmail se guardan en Git.
Si otro cambio avanza la rama, cargar de nuevo el catálogo y procesar de nuevo
antes de hacer fast-forward. El webhook de Gmail debe usar un filtro de remitente
y comandos exactos, y no reemplaza la comprobación de autenticación.

Pruebas: `npm ci --ignore-scripts && npm test` desde esta carpeta. No se
necesitan mensajes reales para las pruebas sintéticas. Para verificar el
circuito real completo se necesita al menos un correo de prueba del remitente
autorizado.

Durante el despliegue el procesador admite catálogos v1 y v2. La galería unificada usa v2 y mantiene los códigos y los mensajes ya procesados.

Si el comando y su argumento quedan claros, se toleran los dos puntos omitidos y comillas emparejadas alrededor del asunto. Se sigue exigiendo remitente autenticado, foto única para altas y código CM exacto para retirar.
