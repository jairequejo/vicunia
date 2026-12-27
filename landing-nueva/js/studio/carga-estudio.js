/** Trae el estudio 3D aparte: nombre, colores y pedido funcionan mientras baja. */
function geometria() {
  if (window.jscadModeling) return Promise.resolve();
  return new Promise((listo, falla) => {
    const script = document.createElement('script');
    script.src = new URL('../../vendor/jscad-modeling.js', import.meta.url).href;
    script.onload = listo;
    script.onerror = () => falla(new Error('No se pudo bajar la geometría 3D'));
    document.head.append(script);
  });
}
export const cargaEstudio = () => geometria().then(() => import('./studio3d.js?v=3'));
