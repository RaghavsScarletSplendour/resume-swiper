import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Start the resume API server.
 * @param {object} opts
 * @param {string} opts.dataDir   Base dir containing "CV of AI", "approved", "rejected".
 * @param {number} opts.port      Port to listen on.
 * @param {string} [opts.staticDir] If set, serve this dir as static files (the built frontend).
 * @returns {Promise<import('http').Server>} resolves once the server is listening.
 */
export function startServer({ dataDir = __dirname, port = 3001, staticDir = null } = {}) {
  const app = express();

  const RESUMES_DIR = path.join(dataDir, 'CV of AI');
  const APPROVED_DIR = path.join(dataDir, 'approved');
  const REJECTED_DIR = path.join(dataDir, 'rejected');

  app.use(cors());
  app.use(express.json());

  // Create all data dirs if needed (incl. the intake folder)
  [RESUMES_DIR, APPROVED_DIR, REJECTED_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  // Resolves `name` inside `dir`, blocking path traversal (e.g. "../../etc/passwd").
  // Returns null if the name is empty or would resolve outside `dir`.
  function safeResolve(dir, name) {
    if (!name) return null;
    const resolvedDir = path.resolve(dir);
    const target = path.resolve(dir, path.basename(name));
    if (target !== path.join(resolvedDir, path.basename(name))) return null;
    return target;
  }

  app.get('/api/resumes', (req, res) => {
    const files = fs.readdirSync(RESUMES_DIR)
      .filter(f => /\.(pdf|docx)$/i.test(f))
      .sort();
    res.json(files);
  });

  app.get('/api/resume/:file', (req, res) => {
    const filePath = safeResolve(RESUMES_DIR, req.params.file);
    if (!filePath || !fs.existsSync(filePath)) return res.status(404).send('Not found');
    res.sendFile(filePath);
  });

  app.post('/api/approve/:file', (req, res) => {
    const src = safeResolve(RESUMES_DIR, req.params.file);
    const dest = safeResolve(APPROVED_DIR, req.params.file);
    if (!src || !dest || !fs.existsSync(src)) return res.status(404).send('Not found');
    fs.renameSync(src, dest);
    res.json({ ok: true });
  });

  app.post('/api/reject/:file', (req, res) => {
    const src = safeResolve(RESUMES_DIR, req.params.file);
    const dest = safeResolve(REJECTED_DIR, req.params.file);
    if (!src || !dest || !fs.existsSync(src)) return res.status(404).send('Not found');
    fs.renameSync(src, dest);
    res.json({ ok: true });
  });

  app.post('/api/undo', (req, res) => {
    const { file, action } = req.body;
    const srcDir = action === 'approve' ? APPROVED_DIR : REJECTED_DIR;
    const src = safeResolve(srcDir, file);
    const dest = safeResolve(RESUMES_DIR, file);
    if (!src || !dest || !fs.existsSync(src)) return res.status(404).send('Not found');
    fs.renameSync(src, dest);
    res.json({ ok: true });
  });

  // Serve the built frontend in packaged/production mode
  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('*', (req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  return new Promise(resolve => {
    const server = app.listen(port, () => {
      console.log(`Resume server running on http://localhost:${port}`);
      resolve(server);
    });
  });
}

// Run standalone (e.g. `npm run server` in dev) when invoked directly.
const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  startServer({ dataDir: __dirname, port: 3001 });
}
