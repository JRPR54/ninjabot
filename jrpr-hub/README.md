# JRPR Hub

La casa web de **JRPR**, comunidad educativa de trading y finanzas personales en español creada por **Javibi** (`@jrpr_54`).

> **Aviso importante:** Contenido educativo, no asesoría financiera. Cero señales de compra o venta, cero promesas de ganancia y cero llaves secretas en el código.

---

## Qué incluye este sitio

Sitio 100% estático construido con **HTML, CSS y JavaScript simples** (sin frameworks, sin costo de servidor y sin proceso de compilación):

1. **Inicio (`index.html`)**: qué es JRPR (educación diaria de mercados y finanzas personales, criterio propio y manejo de riesgo), botón grande a Discord y enlaces oficiales a Instagram (`@jrpr_54`), YouTube (`@JRPR_54`) y TikTok.
2. **Esta semana en JRPR (`semana.html`)**: calendario semanal leído desde un solo archivo (`data/semana.json`), filtrable por plataforma.
3. **Journal de trading (`journal.html`)**: registro de trades con cálculo automático de P&L, emociones, rating **A / B / C**, estadísticas en vivo (win rate, P&L total, **peor fuga** por emoción/rating) y **exportación a CSV**. Todos los datos se guardan en el teléfono/navegador del usuario (`localStorage`) y nunca se envían a un servidor.
4. **Noticias (`noticias.html`)**: tarjetas filtrables por categoría (**Alertas**, **Calendario**, **Mercado**, **JRPR**) y buscador, leídas desde `data/noticias.json`, siempre con su fuente enlazada.
5. **Membresía (`membresia.html`)**: página honesta de "Próximamente", sin precios ni botones de pago.

---

## Estructura de archivos

```text
jrpr-hub/
├── index.html          # Home
├── semana.html         # Esta semana en JRPR
├── journal.html        # Journal de trading (localStorage + CSV)
├── noticias.html       # Noticias por categoría
├── membresia.html      # Membresía "Próximamente"
├── 404.html            # Página 404 personalizada
├── netlify.toml        # Configuración lista para Netlify
├── favicon.svg         # Ícono de marca JR (dorado) + PR (rojo)
├── css/
│   └── styles.css      # Estilos mobile-first
├── js/
│   ├── common.js       # Menú móvil, enlaces oficiales y helpers
│   ├── semana.js       # Carga y filtros de data/semana.json
│   ├── journal.js      # Lógica del Journal, P&L, estadísticas y CSV
│   └── noticias.js     # Carga, filtros y búsqueda de data/noticias.json
└── data/
    ├── links.json      # Enlaces oficiales (Discord, Instagram, YouTube, TikTok)
    ├── semana.json     # Calendario semanal editable
    └── noticias.json   # Noticias editables por categoría
```

---

## Cómo probarlo en tu computadora antes de publicar

Como `semana.html`, `noticias.html` y `links.json` cargan archivos JSON mediante `fetch`, abre la carpeta con un servidor local simple (no con doble clic directo al HTML):

```bash
cd jrpr-hub
python3 -m http.server 8080
```

Luego abre en tu navegador: `http://localhost:8080`

---

## Cómo desplegarlo gratis en Netlify

Tienes dos formas muy rápidas y sin costo (plan Starter gratuito de Netlify):

### Opción A — Conectado a GitHub (recomendada para editar JSON y que se actualice solo)

1. Crea una cuenta gratuita en [netlify.com](https://www.netlify.com/) e inicia sesión con GitHub.
2. Haz clic en **Add new site** → **Import an existing project** → **GitHub**.
3. Selecciona este repositorio.
4. En la pantalla de configuración de despliegue:
   - **Base directory**: `jrpr-hub`
   - **Build command**: *(déjalo vacío)*
   - **Publish directory**: `.` *(o `jrpr-hub` si dejaste Base directory vacío)*
5. Haz clic en **Deploy site**.

A partir de ahí, cada vez que edites `data/semana.json` o `data/noticias.json` y hagas commit/push a tu rama principal (incluso directo desde la web de GitHub), Netlify volverá a publicar los cambios automáticamente en pocos segundos.

> Si decides mover la carpeta `jrpr-hub/` a un repositorio nuevo exclusivo para el sitio, simplemente deja **Base directory** vacío y **Publish directory** en `.` (el archivo `netlify.toml` ya viene listo).

### Opción B — Arrastrar y soltar (Netlify Drop)

1. Entra a [app.netlify.com/drop](https://app.netlify.com/drop).
2. Arrastra la carpeta `jrpr-hub/` completa sobre la página.
3. En segundos tendrás tu URL pública HTTPS lista para compartir o conectar a tu dominio propio.

---

## Antes de publicar: configura tu enlace real de Discord y redes

Abre el archivo **`data/links.json`** y reemplaza la URL de Discord (y confirma el usuario de TikTok):

```json
{
  "nota": "Edita aquí los enlaces oficiales de JRPR. Se actualizan automáticamente en todas las páginas.",
  "discord": {
    "url": "https://discord.gg/TU-INVITACION-PERMANENTE",
    "etiqueta": "Únete al Discord de JRPR",
    "pendienteConfigurar": false
  },
  "instagram": {
    "url": "https://www.instagram.com/jrpr_54/",
    "usuario": "@jrpr_54"
  },
  "youtube": {
    "url": "https://www.youtube.com/@JRPR_54",
    "usuario": "@JRPR_54"
  },
  "tiktok": {
    "url": "https://www.tiktok.com/@jrpr_54",
    "usuario": "@jrpr_54"
  }
}
```

Al guardar `data/links.json`, el enlace se actualiza automáticamente en todas las páginas del sitio.

---

## Cómo editar "Esta semana en JRPR"

Solo necesitas editar **`data/semana.json`**.

1. Cambia `"semana"` por el rango real (por ejemplo `"Del 2 al 8 de diciembre"`).
2. Cambia `"esEjemplo": false` y actualiza `"nota"` (o déjala vacía `""` si no quieres banner).
3. En el arreglo `"eventos"`, edita, agrega o quita objetos con este formato:

```json
{
  "dia": "Lunes",
  "hora": "08:30 ET",
  "titulo": "Lectura de contexto semanal",
  "plataforma": "Discord",
  "tipo": "En vivo",
  "descripcion": "Revisión educativa de los eventos económicos clave de la semana.",
  "url": "https://discord.gg/TU-INVITACION",
  "ejemplo": false
}
```

- Pon `"ejemplo": false` (o elimina la línea) cuando el evento sea real para quitar la etiqueta **EJEMPLO**.
- Si un día no tiene enlace externo, deja `"url": ""`.
- Los botones de filtro por plataforma se generan automáticamente según los valores que escribas en `"plataforma"`.

---

## Cómo editar las Noticias

Solo necesitas editar **`data/noticias.json`**.

1. Cambia `"actualizado"` por la fecha real (por ejemplo `"1 dic 2026"`).
2. Cambia `"esEjemplo": false` y deja `"nota": ""` si no necesitas aviso superior.
3. En `"noticias"`, cada tarjeta debe usar una de las **4 categorías oficiales**:
   - `"Alertas"` (avisos educativos, recordatorios de volatilidad o cambios de horario — nunca señales de compra/venta)
   - `"Calendario"` (fechas macroeconómicas relevantes: IPC, FOMC, empleo, etc.)
   - `"Mercado"` (resúmenes educativos de contexto)
   - `"JRPR"` (anuncios de la comunidad, nuevos videos o dinámicas)

Ejemplo de tarjeta real:

```json
{
  "id": "ipc-diciembre-2026",
  "categoria": "Calendario",
  "fecha": "1 dic 2026",
  "titulo": "Publicación del IPC de Estados Unidos",
  "resumen": "Consulta el horario oficial de publicación para planificar tu gestión de riesgo.",
  "fuenteNombre": "Bureau of Labor Statistics (BLS)",
  "fuenteUrl": "https://www.bls.gov/schedule/news_release/cpi.htm",
  "ejemplo": false
}
```

> **Consejo:** antes de guardar tus cambios en `semana.json` o `noticias.json`, revisa que las comillas `"` y comas `,` estén bien cerradas (puedes validarlo en segundos con un validador de JSON o en tu editor). Si algo falla en el formato JSON, la página mostrará un aviso claro en lugar de romperse.

---

## Sobre el Journal de trading

- Todos los trades se guardan en el navegador del usuario usando `localStorage` bajo la clave `jrpr_hub_journal_v1`.
- El cálculo de P&L es automático:
  - **Long**: `(salida - entrada) × cantidad - comisiones`
  - **Short**: `(entrada - salida) × cantidad - comisiones`
- La métrica **Peor fuga** identifica automáticamente qué emoción acumula mayor pérdida neta (o, en su defecto, las operaciones con Rating C), ayudando al estudiante a enfocar su disciplina donde más impacta.
- El botón **Exportar CSV** descarga un archivo `.csv` compatible con Excel, Google Sheets y Apple Numbers.

---

## Reglas editoriales del proyecto

- Cero señales de compra o venta.
- Cero promesas de rentabilidad o ganancia.
- Cero números inventados (cualquier dato de prueba va etiquetado como **Ejemplo**).
- Disclaimer visible en todo el sitio: *"Contenido educativo, no asesoría financiera"*.
- Sin llaves secretas, tokens ni credenciales en el código.
