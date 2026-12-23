// An .xlsx file is a zip with XML inside. Reading it here keeps the file on the student's own device.
export type Sheet = { name: string; rows: string[][]; joined: { row: number; from: number; to: number }[] };

const plain = (s: string) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (_, hex, dec, name) =>
  name ? { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[name.toLowerCase() as 'lt'] : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)));
const words = (xml = '') => plain([...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?(?<!\/)>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));
/** "A" is 0, "AA" is 26. */
const column = (letters: string) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/** The files in a zip, by name. The list of them is at the end of the zip. */
function unzip(buffer: ArrayBuffer) {
  const view = new DataView(buffer), names = new TextDecoder();
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a zip');
  const files = new Map<string, () => Promise<string>>();
  for (let i = view.getUint16(end + 10, true), at = view.getUint32(end + 16, true); i > 0; i--) {
    const name = names.decode(new Uint8Array(buffer, at + 46, view.getUint16(at + 28, true)));
    const packed = view.getUint16(at + 10, true) === 8, size = view.getUint32(at + 20, true), head = view.getUint32(at + 42, true);
    files.set(name, () => {
      const from = head + 30 + view.getUint16(head + 26, true) + view.getUint16(head + 28, true);
      const data = new Blob([new Uint8Array(buffer, from, size)]).stream();
      return new Response(packed ? data.pipeThrough(new DecompressionStream('deflate-raw')) : data).text();
    });
    at += 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

/** The visible sheets of an .xlsx file. Throws when it is another kind of file, or locked with a password. */
export async function readSheets(buffer: ArrayBuffer): Promise<Sheet[]> {
  const files = unzip(buffer);
  const open = async (name: string) => (await files.get(name)?.())?.replace(/(<\/?)\w+:/g, '$1'); // some programs write <x:c> for <c>
  const book = await open('xl/workbook.xml'), links = await open('xl/_rels/workbook.xml.rels');
  if (!book || !links) throw new Error('Not a workbook');
  const shared = [...((await open('xl/sharedStrings.xml')) ?? '').matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map((m) => words(m[1]));
  const target = new Map([...links.matchAll(/<Relationship\b[^>]*>/g)].map(([tag]) => [/\bId="([^"]*)"/.exec(tag)?.[1], /\bTarget="([^"]*)"/.exec(tag)?.[1]]));

  const sheets: Sheet[] = [];
  for (const [tag] of book.matchAll(/<sheet\b[^>]*>/g)) {
    if (/\bstate="(hidden|veryHidden)"/.test(tag)) continue;
    const path = target.get(/\s\w+:id="([^"]*)"/.exec(tag)?.[1]) ?? '';
    const xml = await open(path.startsWith('/') ? path.slice(1) : `xl/${path}`);
    if (!xml) continue;
    const rows: string[][] = [];
    for (const [, about, inside = ''] of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = /\br="([A-Z]+)(\d+)"/.exec(about), type = /\bt="(\w+)"/.exec(about)?.[1];
      const value = /<v(?:\s[^>]*)?(?<!\/)>([\s\S]*?)<\/v>/.exec(inside)?.[1] ?? '';
      const text = type === 's' ? shared[Number(value)] : type === 'inlineStr' ? words(inside) : type === 'b' ? (value === '1' ? 'TRUE' : 'FALSE') : plain(value);
      if (at && text?.trim()) (rows[Number(at[2]) - 1] ??= [])[column(at[1])] = text.replace(/\s+/g, ' ').trim();
    }
    const joined = [...xml.matchAll(/<mergeCell\b[^>]*\bref="([A-Z]+)(\d+):([A-Z]+)\d+"/g)].map((m) => ({ row: Number(m[2]) - 1, from: column(m[1]), to: column(m[3]) }));
    // Empty rows and cells become '', so nobody trips over a hole.
    sheets.push({ name: plain(/\bname="([^"]*)"/.exec(tag)?.[1] ?? ''), rows: Array.from(rows, (r) => Array.from(r ?? [], (x) => x ?? '')), joined });
  }
  return sheets;
}
