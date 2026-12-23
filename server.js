const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname);
const PORTS = [8080, 8765];
if (process.env.PORT) {
  const p = parseInt(process.env.PORT, 10);
  if (!PORTS.includes(p)) PORTS.unshift(p);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png':  'image/png',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.avif': 'image/avif',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff2':'font/woff2',
  '.woff': 'font/woff',
  '.bin':  'application/octet-stream',
  '.xml':  'application/xml; charset=utf-8',
  '.txt':  'text/plain; charset=utf-8'
};

function handler(req, res) {
  let rawUrl = req.url || '/';
  const qIdx = rawUrl.indexOf('?');
  const rawQuery = qIdx >= 0 ? rawUrl.slice(qIdx) : '';
  let rawPath;
  try {
    rawPath = decodeURIComponent(qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 - Solicitud inválida');
    return;
  }

  // Redirigir la raíz a la landing principal de Vicunia
  if (rawPath === '/' || rawPath === '') {
    res.writeHead(302, { Location: '/landing-nueva/' });
    res.end();
    return;
  }

  // Redirigir /index.html al directorio limpio sin index.html
  if (/\/index\.html$/i.test(rawPath)) {
    const cleanDir = rawPath.replace(/\/index\.html$/i, '/') || '/';
    res.writeHead(301, { Location: cleanDir + rawQuery });
    res.end();
    return;
  }

  // Redirigir rutas .html dentro de /landing-nueva/ a URL limpia sin extensión
  if (/^\/landing-nueva\/.+\.html$/i.test(rawPath)) {
    const cleanRoute = rawPath.replace(/\.html$/i, '');
    res.writeHead(301, { Location: cleanRoute + rawQuery });
    res.end();
    return;
  }

  let filePath = path.join(ROOT, rawPath);

  try {
    if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  } catch (e) {
    // Emular URLs limpias de GitHub Pages
    if (rawPath.endsWith('/') && rawPath.length > 1) {
      const noSlash = rawPath.slice(0, -1);
      const htmlCandidate = path.join(ROOT, noSlash + '.html');
      if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
        res.writeHead(301, { Location: noSlash + rawQuery });
        res.end();
        return;
      }
    } else if (!path.extname(rawPath)) {
      const htmlCandidate = path.join(ROOT, rawPath + '.html');
      if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
        filePath = htmlCandidate;
      }
    }
  }

  const resolvedPath = path.resolve(filePath);

  if (!resolvedPath.startsWith(ROOT + path.sep) && resolvedPath !== ROOT) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 - Acceso denegado');
    return;
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 - Archivo no encontrado');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('500 - Error interno del servidor');
      }
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    res.end(data);
  });
}

const activeServers = [];
PORTS.forEach(port => {
  const s = http.createServer(handler);
  s.on('error', (err) => {
    // Si el puerto ya está en uso, continúa con el otro
  });
  s.listen(port, '0.0.0.0', () => {
    activeServers.push(port);
    if (activeServers.length === 1) {
      console.log('');
      console.log('  🦙  Vicunia — Un detalle tuyo, hecho en Cajamarca');
      console.log('');
      console.log(`  ✅  Web principal:           http://localhost:${port}/landing-nueva/`);
      console.log(`  ✅  Souvenirs y Eventos:     http://localhost:${port}/landing-nueva/souvenirs`);
      console.log(`  ✅  Estudio Clicker 3D:      http://localhost:${port}/landing-nueva/clicker`);
      console.log(`  ✅  Estudio Nombres 3D:      http://localhost:${port}/landing-nueva/personalizar`);
      console.log(`  ✅  Catálogo 3D anterior:    http://localhost:${port}/web/catalogo.html`);
      console.log(`  🎨  Presentación de Marca:   http://localhost:${port}/identidad-vicunia/brand_presentation.html`);
    } else {
      console.log(`  ✅  Disponible también en:   http://localhost:${port}/web/catalogo.html`);
    }
  });
});
