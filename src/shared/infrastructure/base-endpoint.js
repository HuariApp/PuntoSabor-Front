/**
 * Resuelve la URL base del backend a partir de la variable de entorno
 * `VITE_API_URL`, con un valor por defecto para desarrollo local.
 * Se elimina la barra final para poder concatenar rutas de forma segura.
 *
 * @returns {string} URL base sin barra final (p. ej. "http://localhost:5048").
 */
export const BASE_ENDPOINT = () => {
    const raw = import.meta.env.VITE_API_URL || 'http://localhost:5048';
    // Si la variable de entorno viene sin esquema (p. ej. "host.railway.app"
    // en vez de "https://host.railway.app"), el fetch se resuelve como ruta
    // relativa al propio origen del front en vez de ir al backend.
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return withScheme.replace(/\/$/, '');
};
