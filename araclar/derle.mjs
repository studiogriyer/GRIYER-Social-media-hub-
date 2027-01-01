// src/ -> yayin/ (Cloudflare'a yüklenecek klasör) ve yayin-demo/index.html (tek dosyalık demo)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
const ortak = { bundle: true, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'none', logLevel: 'warning' };
await build({ ...ortak, entryPoints: ['src/worker.js'], outfile: 'yayin/_worker.js' });
await build({ ...ortak, entryPoints: ['src/arayuz/canli.js'], outfile: 'yayin/uygulama.js' });
for (const d of ['stil.css', 'index.html', 'simge.svg', 'simge-180.png']) copyFileSync('src/' + d, 'yayin/' + d);
writeFileSync('yayin/stil.css', readFileSync('src/stil.css', 'utf8') + '\n' + readFileSync('src/arayuz/rapor.css', 'utf8'));
// Plan okuma araçları (PDF ve metin tanıma): npm'den kopyalanır, repoya girmez, yalnız “Drive’dan planı al” açılınca yüklenir.
rmSync('yayin/arac', { recursive: true, force: true }); mkdirSync('yayin/arac/cekirdek', { recursive: true }); mkdirSync('yayin/arac/dil');
const N = 'node_modules/', al = (a, b) => copyFileSync(N + a, 'yayin/arac/' + b);
al('pdfjs-dist/legacy/build/pdf.min.mjs', 'pdf.js'); al('pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'pdf-isci.js'); al('tesseract.js/dist/tesseract.esm.min.js', 'metin.js'); al('tesseract.js/dist/worker.min.js', 'metin-isci.js');
// JPEG 2000, JBIG2 ve renk profili çözücüleri: bunlar olmadan bazı planların görselleri boş gelir.
mkdirSync('yayin/arac/cozucu'); for (const w of ['openjpeg.wasm', 'openjpeg_nowasm_fallback.js', 'jbig2.wasm', 'jbig2_nowasm_fallback.js', 'qcms_bg.wasm']) al('pdfjs-dist/wasm/' + w, 'cozucu/' + w); al('pdfjs-dist/iccs/CGATS001Compat-v2-micro.icc', 'cozucu/CGATS001Compat-v2-micro.icc');
for (const c of ['', '-simd', '-relaxedsimd']) al(`tesseract.js-core/tesseract-core${c}-lstm.wasm.js`, `cekirdek/tesseract-core${c}-lstm.wasm.js`);
for (const l of ['tur', 'eng', 'spa']) al(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `dil/${l}.traineddata.gz`);
writeFileSync('yayin/.assetsignore', '_worker.js\n');
const demo = (await build({ ...ortak, entryPoints: ['src/demo/demo.js'], write: false })).outputFiles[0].text;
const f = a => 'data:font/woff2;base64,' + readFileSync(`yayin/fonts/${a}`).toString('base64');
const css = readFileSync('yayin/stil.css', 'utf8').replace(/@font-face\{font-family:Suisse;src:(local\([^)]*\)),url[^;]*;/g, '@font-face{font-family:Suisse;src:$1;').replace('fonts/inter-latin.woff2', f('inter-latin.woff2')).replace('fonts/inter-latin-ext.woff2', f('inter-latin-ext.woff2'));
mkdirSync('yayin-demo', { recursive: true });
writeFileSync('yayin-demo/index.html', `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><title>GRIYER Sosyal Medya Hub</title>
<meta name="claude:search" content="Bir tasarım stüdyosunun sosyal medya müşteri portalı, uydurma verili çalışan demo. Müşteri içerikleri görüp onaylar ya da revizyon ister; ekip dosya linki ekler, onaya gönderir ve aylık raporu hazırlar. Beyaz sayfa, ince çizgi, numaralı bölümler ve lime vurgu.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}</style></head><body><div id="uyg"></div><div id="bildirim" role="status" aria-live="polite"></div>
<script type="module">${demo.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
console.log('yayin/ ve yayin-demo/ hazır');
