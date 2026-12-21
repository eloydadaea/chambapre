const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function extractTextFromCvFile(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('El archivo supera el límite de 5 MB. Comprímelo o pega el texto de tu CV.');
  }

  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    return extractPdfText(file);
  }

  if (
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return extractDocxText(file);
  }

  throw new Error('Formato no soportado. Sube un archivo .pdf o .docx (máx. 5 MB).');
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pagesText: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    let lastY: number | null = null;
    let pageLines = '';

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const text = item.str;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        pageLines += '\n';
      } else if (pageLines.length > 0 && !pageLines.endsWith('\n') && !pageLines.endsWith(' ')) {
        pageLines += ' ';
      }
      pageLines += text;
      if (y !== null) lastY = y;
    }

    pagesText.push(pageLines.trim());
  }

  const combined = pagesText.join('\n\n').replace(/[ \t]+\n/g, '\n').trim();
  if (!combined) {
    throw new Error(
      'No se pudo extraer texto del PDF (puede ser una imagen escaneada). Pega el texto de tu CV manualmente.'
    );
  }
  return combined;
}

async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = (result.value || '').trim();
  if (!text) {
    throw new Error('El archivo .docx no contiene texto legible. Intenta pegando tu CV.');
  }
  return text;
}
