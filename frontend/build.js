import esbuild from 'esbuild-wasm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function build() {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const apiBaseUrl = (process.env.VITE_API_BASE_URL || '').trim();
  const distDir = path.join(__dirname, 'dist');

  console.log(`Bundling React application into dist/bundle.js (${isProd ? 'production' : 'development'})...`);
  if (apiBaseUrl) {
    console.log(`Using API base URL: ${apiBaseUrl}`);
  } else {
    console.log('No VITE_API_BASE_URL set; falling back to relative /api path.');
  }

  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  await esbuild.build({
    entryPoints: [path.join(__dirname, 'src', 'main.jsx')],
    bundle: true,
    outfile: path.join(distDir, 'bundle.js'),
    loader: {
      '.js': 'jsx',
      '.jsx': 'jsx',
      '.css': 'css',
      '.svg': 'dataurl',
      '.png': 'dataurl'
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development'),
      '__BUSLINK_API_BASE_URL__': JSON.stringify(apiBaseUrl),
      'global': 'window'
    },
    sourcemap: !isProd,
    minify: isProd
  });

  // Copy static assets from public/ if present
  const publicDir = path.join(__dirname, 'public');
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true });
  }

  // Generate standalone dist/index.html for static hosts like Vercel
  const indexSrc = path.join(__dirname, 'index.html');
  if (fs.existsSync(indexSrc)) {
    let html = fs.readFileSync(indexSrc, 'utf8');
    html = html
      .replace(/^[ \t]*<link\s+rel="stylesheet"\s+href="\/src\/index\.css"\s*\/?>[ \t]*\r?\n/m, '')
      .replaceAll('/dist/bundle.css', '/bundle.css')
      .replaceAll('/dist/bundle.js', '/bundle.js');
    fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
  }

  console.log('Bundle completed successfully! Size:', fs.statSync(path.join(distDir, 'bundle.js')).size, 'bytes');
  esbuild.stop();
}

build().catch(err => {
  console.error('Build failed:', err);
  process.exit(1);
});
