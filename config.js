/*
 * CONFIGURACIÓN DE LA APP DE MENÚS – solo hay que tocar este archivo.
 *
 * API_URL: dirección del puente de Apps Script (termina en /exec).
 *          Vacía = MODO DEMOSTRACIÓN: datos de ejemplo guardados solo en este dispositivo.
 * PREFIJO: prefijo de almacenamiento y caché ('menuspru-' en pruebas; 'mm-menus-' en la real).
 * TELEFONO_AVISO: teléfono de gestión para avisar si un dato del evento está mal
 *          (aparece el botón «Llamar a gestión»). Vacío = solo se muestra el texto.
 */
window.CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycby4Q22ZRzJ8KTCdQCPtsJ8hEd7PkeSR038ivS9r1YxNhZWQn724fBFucBbfZkEo9_J2Yg/exec',
  PREFIJO: 'menuspru-',
  NOMBRE_CASA: 'Casa María Madre',
  NOMBRE_APP: 'Menús',
  VERSION: '0.14.0',
  TRAZAS: true, // 0.5.10: trazas activadas solo en pruebas
  QR_OPINIONES: true, // 0.11.0: QR del comedor (necesita el puente A2.9); solo en pruebas
  TELEFONO_AVISO: ''
};
