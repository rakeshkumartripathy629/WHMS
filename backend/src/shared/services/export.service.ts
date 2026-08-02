import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { BadRequestException } from '@core/exceptions/BadRequestException';

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface ExportColumn {
  header: string;
  key: string;
  width?: number;
}

function escapeCsv(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(rows: Array<Record<string, unknown>>, columns: ExportColumn[]): string {
  const header = columns.map((col) => escapeCsv(col.header)).join(',');
  const body = rows
    .map((row) => columns.map((col) => escapeCsv(row[col.key])).join(','))
    .join('\r\n');
  return `${header}\r\n${body}`;
}

export function toCsvBuffer(rows: Array<Record<string, unknown>>, columns: ExportColumn[]): Buffer {
  return Buffer.from(toCsv(rows, columns), 'utf8');
}

export async function toExcelBuffer(
  rows: Array<Record<string, unknown>>,
  columns: ExportColumn[],
  sheetName = 'Sheet1'
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  sheet.columns = columns.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width ?? 20
  }));

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1F2937' }
  };
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

  rows.forEach((row) => {
    const excelRow = sheet.addRow({});
    columns.forEach((col, index) => {
      const cell = excelRow.getCell(index + 1);
      cell.value = row[col.key] as never;
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export function toPdfBuffer(
  title: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  options: { landscape?: boolean } = {}
): Buffer {
  const doc = new PDFDocument({
    size: options.landscape ? 'A4' : 'A4',
    layout: options.landscape ? 'landscape' : 'portrait',
    margin: 40,
    bufferPages: true
  });

  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  doc.on('end', () => {});

  doc.fontSize(18).fillColor('#1F2937').text(title, { align: 'center' });
  doc.moveDown();
  doc.fontSize(9).fillColor('#6B7280').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
  doc.moveDown(2);

  const columnWidth = (pageWidth: number) => {
    const width = pageWidth / headers.length;
    return Math.max(width, 40);
  };

  const drawTable = (): void => {
    const pageWidth = doc.page.width - 80;
    const cellWidth = columnWidth(pageWidth);
    const startX = 40;
    let y = doc.y;

    doc.fontSize(8);
    doc.fillColor('#111827');

    doc.rect(startX, y, pageWidth, 18).fill('#1F2937');
    doc.fillColor('#FFFFFF');
    headers.forEach((header, i) => {
      doc.text(header, startX + i * cellWidth + 4, y + 5, {
        width: cellWidth - 8,
        ellipsis: true
      });
    });
    y += 18;

    doc.fillColor('#111827');
    rows.forEach((row) => {
      if (y > doc.page.height - 80) {
        doc.addPage();
        y = doc.page.margins.top + 20;
      }
      doc.rect(startX, y, pageWidth, 16).strokeColor('#E5E7EB').stroke();
      row.forEach((cell, i) => {
        doc.fillColor('#374151');
        doc.text(String(cell), startX + i * cellWidth + 4, y + 4, {
          width: cellWidth - 8,
          ellipsis: true
        });
      });
      y += 16;
    });
  };

  drawTable();
  doc.end();

  return Buffer.concat(chunks);
}

export async function exportToBuffer(
  format: ExportFormat,
  rows: Array<Record<string, unknown>>,
  columns: ExportColumn[],
  options: { title?: string; sheetName?: string } = {}
): Promise<Buffer> {
  switch (format) {
    case 'csv':
      return toCsvBuffer(rows, columns);
    case 'excel':
      return toExcelBuffer(rows, columns, options.sheetName);
    case 'pdf':
      return toPdfBuffer(
        options.title ?? 'Report',
        columns.map((col) => col.header),
        rows.map((row) => columns.map((col) => row[col.key] as string | number)),
        { landscape: columns.length > 6 }
      );
    default:
      throw new BadRequestException(`Unsupported export format: ${format}`);
  }
}

export function exportContentType(format: ExportFormat): string {
  switch (format) {
    case 'csv':
      return 'text/csv';
    case 'excel':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'pdf':
      return 'application/pdf';
    default:
      return 'application/octet-stream';
  }
}

export function exportFileExtension(format: ExportFormat): string {
  switch (format) {
    case 'csv':
      return '.csv';
    case 'excel':
      return '.xlsx';
    case 'pdf':
      return '.pdf';
    default:
      return '.bin';
  }
}
