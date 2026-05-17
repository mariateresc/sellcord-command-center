import {
  PDFDocument,
  rgb,
  StandardFonts,
  PDFFont,
  PDFPage,
} from "pdf-lib";
import fs from "fs";
import path from "path";

const LETTERHEAD_HEIGHT_PT = 115;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN_LEFT = 50;
const MARGIN_RIGHT = 50;
const CONTENT_TOP = PAGE_HEIGHT - LETTERHEAD_HEIGHT_PT - 20;
const FOOTER_HEIGHT = 30;

interface TextLine {
  text: string;
  bold?: boolean;
  indent?: number;
  fontSize?: number;
  spaceBefore?: number;
}

function parseContent(content: string): TextLine[] {
  const lines: TextLine[] = [];
  for (const raw of content.split("\n")) {
    const line = raw.trimEnd();
    if (!line) {
      lines.push({ text: "", spaceBefore: 4 });
      continue;
    }
    // Numbered step: "1. **Title**"
    const numberedBold = line.match(/^(\d+\.\s+)\*\*(.+?)\*\*(.*)$/);
    if (numberedBold) {
      lines.push({ text: `${numberedBold[1]}${numberedBold[2]}${numberedBold[3]}`, bold: true, spaceBefore: 8 });
      continue;
    }
    // Bold line: "**text**"
    const boldLine = line.match(/^\*\*(.+)\*\*$/);
    if (boldLine) {
      lines.push({ text: boldLine[1], bold: true, spaceBefore: 6 });
      continue;
    }
    // Bullet
    if (line.match(/^[-•]\s/)) {
      lines.push({ text: line.replace(/^[-•]\s/, "• "), indent: 16 });
      continue;
    }
    // Sub-bullet
    if (line.match(/^\s{2,}[-•o]\s/)) {
      lines.push({ text: line.replace(/^\s+[-•o]\s/, "◦ "), indent: 32 });
      continue;
    }
    lines.push({ text: line });
  }
  return lines;
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  if (!text) return [""];
  const words = text.split(" ");
  const wrapped: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(test, fontSize) <= maxWidth) {
      current = test;
    } else {
      if (current) wrapped.push(current);
      current = word;
    }
  }
  if (current) wrapped.push(current);
  return wrapped.length ? wrapped : [""];
}

export async function generateBrandedPDF(
  title: string,
  content: string
): Promise<Uint8Array> {
  const letterheadPath = path.join(process.cwd(), "public", "letterhead.pdf");
  const letterheadBytes = fs.readFileSync(letterheadPath);
  const letterheadDoc = await PDFDocument.load(letterheadBytes);
  const [lhPage] = letterheadDoc.getPages();

  const pdfDoc = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const contentWidth = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
  const lineHeight = 14;
  const bodyFontSize = 10;
  const titleFontSize = 14;

  const lines = parseContent(content);

  let page: PDFPage | null = null;
  let y = 0;

  function newPage() {
    page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = CONTENT_TOP;
  }

  function ensureSpace(needed: number) {
    if (!page || y - needed < FOOTER_HEIGHT + 10) newPage();
  }

  function drawFooter(p: PDFPage) {
    const footerText = "© 2026 SellCord. All Rights Reserved.";
    const w = regularFont.widthOfTextAtSize(footerText, 8);
    p.drawText(footerText, {
      x: (PAGE_WIDTH - w) / 2,
      y: 18,
      size: 8,
      font: regularFont,
      color: rgb(0.5, 0.5, 0.5),
    });
  }

  newPage();

  // Title
  ensureSpace(titleFontSize + 8);
  const titleWrapped = wrapText(title, boldFont, titleFontSize, contentWidth);
  for (const tl of titleWrapped) {
    page!.drawText(tl, { x: MARGIN_LEFT, y, size: titleFontSize, font: boldFont, color: rgb(0.12, 0.25, 0.69) });
    y -= titleFontSize + 4;
  }
  y -= 8;

  for (const line of lines) {
    const fs = line.fontSize ?? bodyFontSize;
    const spaceBefore = line.spaceBefore ?? 0;
    const font = line.bold ? boldFont : regularFont;
    const indent = line.indent ?? 0;
    const maxW = contentWidth - indent;

    ensureSpace(fs + lineHeight + spaceBefore);
    y -= spaceBefore;

    if (!line.text) { y -= 4; continue; }

    const wrapped = wrapText(line.text, font, fs, maxW);
    for (const wl of wrapped) {
      ensureSpace(fs + 4);
      page!.drawText(wl, {
        x: MARGIN_LEFT + indent,
        y,
        size: fs,
        font,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= lineHeight;
    }
  }

  // Add footer to all pages and embed letterhead
  const pageCount = pdfDoc.getPageCount();
  const finalDoc = await PDFDocument.create();

  for (let i = 0; i < pageCount; i++) {
    const srcPage = pdfDoc.getPage(i);
    drawFooter(srcPage);

    // Embed letterhead on each page
    const lhEmbedded = await finalDoc.embedPage(lhPage, {
      left: 0,
      bottom: PAGE_HEIGHT - LETTERHEAD_HEIGHT_PT,
      right: PAGE_WIDTH,
      top: PAGE_HEIGHT,
    });

    const [embeddedContent] = await finalDoc.embedPages([srcPage]);
    const outPage = finalDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

    // Draw content first
    outPage.drawPage(embeddedContent, { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT });
    // Overlay letterhead on top
    outPage.drawPage(lhEmbedded, { x: 0, y: PAGE_HEIGHT - LETTERHEAD_HEIGHT_PT, width: PAGE_WIDTH, height: LETTERHEAD_HEIGHT_PT });
  }

  return finalDoc.save();
}
