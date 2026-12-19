import { Logger } from '@nestjs/common';

// Envío de correos con la API de Brevo (solo texto + HTML, sin adjuntos).
// Sin BREVO_API_KEY (desarrollo) no envía nada: escribe el aviso en el log.
const logger = new Logger('Correo');

// Nombre descriptivo con el que el público ve el portal: asunto, encabezado, pie, remitente
// y emisor del QR de la app autenticadora. Servicios, URLs y variables conservan su nombre.
export const NOMBRE_PORTAL = 'Alquiler de vivienda';
const NOMBRE_ANTERIOR = /colombia\s*tech/i;

/** Nombre del remitente: BREVO_REMITENTE_NOMBRE, o el del portal si viene vacía o con el nombre anterior. */
export function nombreRemitente(): string {
  const valor = (process.env.BREVO_REMITENTE_NOMBRE || '').trim();
  return !valor || NOMBRE_ANTERIOR.test(valor) ? NOMBRE_PORTAL : valor;
}

/** Correo del remitente; admite BREVO_REMITENTE como "correo" o "Nombre <correo>". */
export function correoRemitente(): string {
  const valor = (process.env.BREVO_REMITENTE || '').trim();
  const m = valor.match(/<([^>]+)>/);
  return (m ? m[1] : valor).trim();
}

// Colores del sitio (Tailwind: barra gray-800, acento emerald-600, fondo
// emerald-50 de la portada): el correo se ve como la aplicación.
const C = {
  fondo: '#F7FDFA',
  superficie: '#FFFFFF',
  borde: '#E5E7EB',
  texto: '#111827',
  suave: '#4B5563',
  acento: '#059669',
  cabecera: '#1F2937',
  cabeceraTexto: '#FFFFFF',
};
const FUENTE = "Inter,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

const escaparHtml = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

const MONO = "ui-monospace,'SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace";
const sitio = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

/** Blanco o tinta según el brillo del color, para que el texto del botón siempre se lea. */
function textoSobre(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111827' : '#FFFFFF';
}

// ── Componentes del cuerpo (el texto de personas se escapa antes de llegar aquí) ──

export const titulo = (texto: string) =>
  `<h1 style="margin:0 0 12px;font-family:${FUENTE};font-size:22px;line-height:1.3;font-weight:700;color:${C.texto};">${escaparHtml(texto)}</h1>`;

export const parrafo = (contenidoHtml: string) =>
  `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${C.texto};">${contenidoHtml}</p>`;

/** Código de un solo uso en grande, con su vencimiento. */
export const codigo = (valor: string, minutos: number) =>
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;">' +
  `<tr><td align="center" style="padding:22px 16px;background:${C.fondo};border:1px solid ${C.borde};border-radius:12px;">` +
  `<div style="font-family:${MONO};font-size:34px;line-height:1.1;font-weight:700;letter-spacing:10px;color:${C.texto};padding-left:10px;">${escaparHtml(valor)}</div>` +
  `<div style="margin-top:10px;font-size:12px;line-height:1.4;color:${C.suave};">Vence en ${minutos} minutos &middot; sirve una sola vez</div>` +
  '</td></tr></table>';

/** Botón que respetan Gmail, Outlook y Apple Mail, con el enlace en texto por si el botón no abre. */
export function boton(texto: string, url: string): string {
  const u = escaparHtml(url);
  return (
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 14px;"><tr>' +
    `<td style="border-radius:8px;background:${C.acento};">` +
    `<a href="${u}" style="display:inline-block;padding:12px 24px;font-family:${FUENTE};font-size:15px;font-weight:600;` +
    `line-height:1.2;color:${textoSobre(C.acento)};text-decoration:none;border-radius:8px;">${escaparHtml(texto)}</a></td></tr></table>` +
    `<p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:${C.suave};word-break:break-all;">` +
    `Si el botón no abre, copia este enlace en el navegador:<br><a href="${u}" style="color:${C.suave};">${u}</a></p>`
  );
}

/** Recuadro de seguridad (ámbar). */
export const aviso = (contenidoHtml: string) =>
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 6px;">' +
  '<tr><td style="padding:12px 14px;background:#FFF8EB;border-left:3px solid #D97706;border-radius:6px;' +
  `font-size:13px;line-height:1.55;color:${C.texto};">&#128274; ${contenidoHtml}</td></tr></table>`;

/** Vista previa de la bandeja: el primer párrafo después del saludo. */
function previa(texto: string): string {
  const partes = texto.split('\n\n').map((p) => p.trim()).filter(Boolean);
  const linea = partes.length > 1 && /^hola/i.test(partes[0]) ? partes[1] : partes[0] || '';
  return linea.replace(/\s+/g, ' ').slice(0, 140);
}

/** Marco del correo: vista previa oculta, cabecera con logo y marca, tarjeta y pie con enlace al portal. */
export function documento(asunto: string, contenido: string, textoPrevio = ''): string {
  const oculto = textoPrevio
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escaparHtml(textoPrevio)}${'&#8204;&nbsp;'.repeat(40)}</div>`
    : '';
  return (
    '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' +
    `<title>${escaparHtml(asunto)}</title></head>` +
    `<body style="margin:0;padding:0;background:${C.fondo};-webkit-text-size-adjust:100%;">${oculto}` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fondo};padding:32px 12px;"><tr><td align="center">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:${C.superficie};` +
    `border:1px solid ${C.borde};border-radius:14px;overflow:hidden;font-family:${FUENTE};color:${C.texto};` +
    'box-shadow:0 1px 2px rgba(16,24,40,.04),0 8px 24px rgba(16,24,40,.06);">' +
    `<tr><td style="height:4px;line-height:4px;font-size:0;background:${C.acento};">&nbsp;</td></tr>` +
    `<tr><td style="background:${C.cabecera};padding:20px 32px;">` +
    `<img src="${sitio()}/apple-touch-icon.png" width="36" height="36" alt="" style="vertical-align:middle;border:0;border-radius:8px;margin-right:12px;">` +
    `<span style="vertical-align:middle;font-size:17px;font-weight:700;letter-spacing:-0.01em;color:${C.cabeceraTexto};">${NOMBRE_PORTAL}</span></td></tr>` +
    `<tr><td style="padding:30px 32px 14px;font-size:15px;line-height:1.6;color:${C.texto};">${contenido}</td></tr>` +
    `<tr><td style="padding:18px 32px 24px;border-top:1px solid ${C.borde};font-size:12px;line-height:1.6;color:${C.suave};">` +
    `Correo automático de <a href="${sitio()}" style="color:${C.suave};font-weight:600;">${NOMBRE_PORTAL}</a>. ` +
    'No respondas a este mensaje. Si no esperabas este correo, puedes ignorarlo con tranquilidad.</td></tr>' +
    '</table></td></tr></table></body></html>'
  );
}

export async function enviarCorreo(
  destino: string,
  nombre: string,
  asunto: string,
  texto: string,
  html: string,
): Promise<boolean> {
  const clave = (process.env.BREVO_API_KEY || '').trim();
  const remitente = correoRemitente();
  if (!clave || !remitente) {
    logger.log(`[correo local] Para ${destino} | ${asunto}\n${texto}`);
    return false;
  }
  try {
    const respuesta = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': clave, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: remitente, name: nombreRemitente() },
        // Brevo responde 400 si "name" va vacío.
        to: [nombre && nombre.trim() ? { email: destino, name: nombre.trim() } : { email: destino }],
        subject: asunto,
        textContent: texto,
        htmlContent: documento(asunto, html, previa(texto)),
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!respuesta.ok) logger.error(`Brevo respondió ${respuesta.status}`);
    return respuesta.ok;
  } catch (error) {
    // El usuario recibe la misma respuesta genérica igual.
    logger.error(`Brevo no aceptó el correo: ${(error as Error).message}`);
    return false;
  }
}
