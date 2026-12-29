const fs = require("fs");
const path = require("path");
const { createCanvas } = require("@napi-rs/canvas");

async function renderPdf(pdfPath, outDir, prefix) {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const loadingTask = pdfjsLib.getDocument({ data });
  const doc = await loadingTask.promise;
  fs.mkdirSync(outDir, { recursive: true });

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = createCanvas(viewport.width, viewport.height);
    const ctx = canvas.getContext("2d");
    await page.render({ canvasContext: ctx, viewport }).promise;
    const outPath = path.join(outDir, `${prefix}-page-${String(i).padStart(2, "0")}.png`);
    fs.writeFileSync(outPath, canvas.toBuffer("image/png"));
    console.log(outPath);
  }
}

async function main() {
  const dir = path.join(__dirname, "..", "source-pdfs", "apgcl");
  const outDir = path.join(dir, "jm-gs-pages");
  await renderPdf(
    path.join(dir, "jm-gs.pdf"),
    outDir,
    "qpaper"
  );
  await renderPdf(
    path.join(dir, "jm-gs-answer-key.pdf"),
    outDir,
    "answerkey"
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
