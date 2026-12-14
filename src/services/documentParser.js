import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * 智能裁剪参考文献（References / Acknowledgments）及过长尾部，减少无用 Token 消耗
 */
export function cleanPaperText(rawText, { stripReferences = true, maxChars = 36000 } = {}) {
  let text = (rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const rawLength = text.length;
  let referencesTrimmed = false;

  if (stripReferences && text.length > 4000) {
    // 仅在文章后半段查找独立的 References 标题，避免误伤正文里的 "references" 单词
    const searchStart = Math.floor(text.length * 0.45);
    const tail = text.slice(searchStart);
    const refMatch = tail.match(/\n\s*(?:\d+\.?\s+)?(?:REFERENCES|References|BIBLIOGRAPHY|Bibliography)\s*\n/);
    if (refMatch && typeof refMatch.index === 'number') {
      text = text.slice(0, searchStart + refMatch.index).trim();
      referencesTrimmed = true;
    }
  }

  let truncated = false;
  if (text.length > maxChars) {
    text = text.slice(0, maxChars) + '\n\n[...后文已按长度上限截断，核心问题/方法/实验已完整包含...]';
    truncated = true;
  }

  return {
    cleanedText: text,
    rawLength,
    finalLength: text.length,
    referencesTrimmed,
    truncated
  };
}

/**
 * 本地解析用户上传的论文文档（支持 PDF / Markdown / TXT / LaTeX）
 */
export async function parsePaperFile(file, options = {}) {
  const name = file.name || 'untitled';
  const ext = name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    const pageTexts = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let lastY = null;
      let pageStr = '';
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = item.transform ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          pageStr += '\n';
        } else if (pageStr && !pageStr.endsWith(' ') && !pageStr.endsWith('\n')) {
          pageStr += ' ';
        }
        pageStr += item.str;
        lastY = y;
      }
      pageTexts.push(`--- Page ${i} ---\n${pageStr.trim()}`);
    }

    const combined = pageTexts.join('\n\n');
    const cleaned = cleanPaperText(combined, options);
    return {
      fileName: name,
      fileType: 'PDF',
      pageCount: pdf.numPages,
      ...cleaned
    };
  }

  if (['md', 'txt', 'tex', 'markdown'].includes(ext)) {
    const text = await file.text();
    const cleaned = cleanPaperText(text, options);
    return {
      fileName: name,
      fileType: ext.toUpperCase(),
      pageCount: null,
      ...cleaned
    };
  }

  throw new Error(`暂不支持 .${ext || '?'} 格式，请上传 PDF / MD / TXT / TEX 文档`);
}
