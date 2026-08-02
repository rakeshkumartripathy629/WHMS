import { toCsv, toCsvBuffer } from '@shared/services/export.service';

describe('csv export', () => {
  const columns = [
    { header: 'SKU', key: 'sku' },
    { header: 'Name', key: 'name' },
    { header: 'Qty', key: 'qty' }
  ];

  it('produces a header row', () => {
    const csv = toCsv([], columns);
    expect(csv).toBe('SKU,Name,Qty\r\n');
  });

  it('escapes commas and quotes in fields', () => {
    const csv = toCsv([{ sku: 'A1', name: 'Widget, "Pro"', qty: 5 }], columns);
    expect(csv).toContain('"Widget, ""Pro"""');
  });

  it('returns a UTF-8 buffer', () => {
    const buffer = toCsvBuffer([{ sku: 'A1', name: 'X', qty: 1 }], columns);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.toString('utf8')).toContain('A1');
  });
});
