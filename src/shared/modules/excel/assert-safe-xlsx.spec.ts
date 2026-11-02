import { deflateRawSync } from 'node:zlib';

import { assertSafeXlsx, ExcelReadError } from './assert-safe-xlsx';

type Entry = { name: string; content: Buffer; declaredSize?: number };

// Builds a minimal zip (deflated entries); `declaredSize` forges the size the
// central directory claims, as a zip bomb would.
function zip(entries: Entry[]) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;

  for (const { name, content, declaredSize } of entries) {
    const data = deflateRawSync(content);
    const nameBytes = Buffer.from(name);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(declaredSize ?? content.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(declaredSize ?? content.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);

    locals.push(local, nameBytes, data);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }

  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...locals, directory, end]);
}

const LIMITS = {
  maxUnzippedBytes: 1024 * 1024,
  maxZipEntries: 10,
  timeoutMs: 1000,
};

describe('assertSafeXlsx', () => {
  const xlsxParts: Entry[] = [
    { name: '[Content_Types].xml', content: Buffer.from('<Types/>') },
    { name: 'xl/workbook.xml', content: Buffer.from('<workbook/>') },
  ];

  it('accepts an xlsx within the limits, with [Content_Types].xml anywhere', () => {
    const file = zip([
      ...xlsxParts.slice(1),
      {
        name: 'xl/worksheets/sheet1.xml',
        content: Buffer.alloc(500 * 1024, 'a'),
      },
      xlsxParts[0],
    ]);

    expect(() => assertSafeXlsx(file, LIMITS)).not.toThrow();
  });

  it('rejects a zip bomb that lies about its size', () => {
    const bomb = zip([
      {
        name: 'xl/worksheets/sheet1.xml',
        content: Buffer.alloc(50 * 1024 * 1024),
        declaredSize: 1024,
      },
    ]);

    expect(bomb.length).toBeLessThan(100 * 1024);
    expect(() => assertSafeXlsx(bomb, LIMITS)).toThrow(
      new ExcelReadError('The file is too large once unzipped (limit 1 MB).'),
    );
  });

  it('rejects a zip whose declared sizes add up past the limit', () => {
    const file = zip([
      { name: 'a.xml', content: Buffer.alloc(600 * 1024) },
      { name: 'b.xml', content: Buffer.alloc(600 * 1024) },
    ]);

    expect(() => assertSafeXlsx(file, LIMITS)).toThrow(
      /too large once unzipped/,
    );
  });

  it('rejects too many entries', () => {
    const content = Buffer.from('x');
    const file = zip([
      { name: '0.xml', content },
      { name: '1.xml', content },
      { name: '2.xml', content },
      { name: '3.xml', content },
      { name: '4.xml', content },
      { name: '5.xml', content },
      { name: '6.xml', content },
      { name: '7.xml', content },
      { name: '8.xml', content },
      { name: '9.xml', content },
      { name: '10.xml', content },
    ]);

    expect(() => assertSafeXlsx(file, LIMITS)).toThrow(
      new ExcelReadError('The file contains too many internal parts (11).'),
    );
  });

  it('rejects a zip that is not a workbook', () => {
    const file = zip([{ name: 'photo.jpg', content: Buffer.from('jpeg') }]);

    expect(() => assertSafeXlsx(file, LIMITS)).toThrow(
      new ExcelReadError('The file is not a valid .xlsx file.'),
    );
  });

  it('rejects a workbook with macros', () => {
    const file = zip([
      ...xlsxParts,
      { name: 'xl/vbaProject.bin', content: Buffer.from('macro') },
    ]);

    expect(() => assertSafeXlsx(file, LIMITS)).toThrow(
      new ExcelReadError(
        'Workbooks with macros are not accepted. Save the file as .xlsx.',
      ),
    );
  });

  it('rejects files that are not zips, or are cut short', () => {
    const file = zip([{ name: 'a.xml', content: Buffer.from('hello') }]);
    const notValid = new ExcelReadError('The file is not a valid .xlsx file.');

    expect(() =>
      assertSafeXlsx(Buffer.from('name,email\nann,a@x.com'), LIMITS),
    ).toThrow(notValid);
    expect(() => assertSafeXlsx(file.subarray(10), LIMITS)).toThrow(notValid);
  });
});
