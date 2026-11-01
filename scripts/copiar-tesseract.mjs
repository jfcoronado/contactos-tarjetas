// Copia los archivos de Tesseract.js a public/tesseract/ para servirlos desde nuestro dominio
// (Constitución I: nada se descarga de terceros). Se ejecuta antes de `dev` y `build`.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = (...p) => join(raiz, 'node_modules', ...p);
const destino = join(raiz, 'public', 'tesseract');

const archivos = [
  [nm('tesseract.js', 'dist', 'worker.min.js'), 'worker.min.js'],
  // Solo las variantes LSTM (las que usa OEM.LSTM_ONLY); Tesseract elige según lo que soporte el teléfono.
  ...['lstm', 'simd-lstm', 'relaxedsimd-lstm'].map((v) => [
    nm('tesseract.js-core', `tesseract-core-${v}.wasm.js`),
    `core/tesseract-core-${v}.wasm.js`,
  ]),
  // Datos de idioma "best_int": buena precisión y menos peso.
  ...['spa', 'eng'].map((idioma) => [
    nm('@tesseract.js-data', idioma, '4.0.0_best_int', `${idioma}.traineddata.gz`),
    `lang/${idioma}.traineddata.gz`,
  ]),
];

for (const [origen, nombre] of archivos) {
  const final = join(destino, nombre);
  mkdirSync(dirname(final), { recursive: true });
  copyFileSync(origen, final);
}
console.log(`Tesseract: ${archivos.length} archivos copiados a public/tesseract/`);
