import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { findRows, readCounts, readRows, sameName, toAdd } from './tracker.ts';
import { readSheets } from './xlsx.ts';

/** A small .xlsx file. Every name in it is invented. */
function xlsx(files: Record<string, string>, pack = true) {
  const parts: Buffer[] = [], list: Buffer[] = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = pack ? deflateRawSync(Buffer.from(text)) : Buffer.from(text), head = Buffer.alloc(30), entry = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50); head.writeUInt16LE(name.length, 26);
    entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(pack ? 8 : 0, 10); entry.writeUInt32LE(data.length, 20); entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(at, 42);
    parts.push(head, Buffer.from(name), data); list.push(entry, Buffer.from(name));
    at += 30 + name.length + data.length;
  }
  const end = Buffer.alloc(22), listed = Buffer.concat(list);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(listed.length, 12); end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, listed, end])).buffer;
}
const cell = (at: string, text: string) => `<c r="${at}" t="inlineStr"><is><t>${text}</t></is></c>`;
const FILES = {
  'xl/workbook.xml': '<workbook xmlns:r="x"><sheets><sheet name="OLD" sheetId="1" state="hidden" r:id="r1"/><sheet name="SECTION A &amp; B" sheetId="2" r:id="r2"/><sheet name="NOTES" sheetId="3" r:id="r3"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Target="worksheets/sheet2.xml" Id="r2"/><Relationship Id="r3" Target="/xl/worksheets/sheet3.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>STUDENT\'S NAME</t></si><si/><si><r><t>COM</t></r><r><t xml:space="preserve">PLETE </t></r></si></sst>',
  'xl/worksheets/sheet1.xml': `<worksheet>${cell('B2', "STUDENT'S NAME")}${cell('C2', 'MAJOR (3)')}${cell('B3', 'Hidden, Person')}</worksheet>`,
  'xl/worksheets/sheet2.xml': `<worksheet><cols><col min="1"/></cols><sheetData>
    <row r="1">${cell('C1', 'MEDICAL- SURGICAL REQUIREMENTS')}</row>
    <row r="2"><c r="A2" s="4"/><c r="B2" t="s"><v>0</v></c>${cell('C2', 'MAJOR (3)')}${cell('D2', 'HEMO READINGS + 2 Flow sheets')}${cell('E2', 'ACTUAL Immediate Cord Care (3 actual + 1 Noelle)')}${cell('F2', "(2) BALLARD'S ASSESSMENT 1 High Risk, 1 Well Baby (with Apgar)")}${cell('H2', '(3) APGAR SCORING (Cord Care)')}${cell('I2', 'RESEARCH (Hard Bound)')}${cell('J2', '1ST DOSE')}${cell('AA2', 'GROUP THERAPY (1)')}</row>
    <row r="3">${cell('B3', 'Sampleton, Mika Rose')}<c r="C3"><v>2.0</v></c><c r="D3" t="s"><v>2</v></c><c r="E3"><v>4</v></c>${cell('F3', '1 - HR')}${cell('G3', '0 - WB')}${cell('H3', 'NO SUBMISSION')}${cell('I3', 'Hard bound sent in July')}<c r="J3" t="b"><v>1</v></c>${cell('AA3', 'DONE (09/02/25)')}</row>
    <row r="4">${cell('B4', 'Sampleton, Nina')}<c r="C4"><v>45900</v></c></row>
    <row r="5"><c r="A5"><v>2</v></c><c r="C5"><v>17</v></c></row></sheetData><mergeCells><mergeCell ref="F2:G2"/></mergeCells></worksheet>`,
  'xl/worksheets/sheet3.xml': `<x:worksheet><x:c r="A1" t="str"><x:v>Nothing here</x:v></x:c></x:worksheet>`,
};

test('an Excel file is read sheet by sheet, without the hidden ones', async () => {
  for (const pack of [true, false]) {
    const sheets = await readSheets(xlsx(FILES, pack));
    assert.deepEqual(sheets.map((s) => s.name), ['SECTION A & B', 'NOTES']);
    assert.equal(sheets[0].rows[1][1], "STUDENT'S NAME");
    assert.equal(sheets[0].rows[2][3], 'COMPLETE', 'text in two styles is one text');
    assert.equal(sheets[1].rows[0][0], 'Nothing here');
  }
  await assert.rejects(readSheets(new TextEncoder().encode('Name,Major\nMika,2, and so on').buffer));
  await assert.rejects(readSheets(xlsx({ 'word/document.xml': '<x/>' })), 'a Word file is a zip too');
});

test('a row becomes counts, by the titles of the columns', async () => {
  const rows = readRows(await readSheets(xlsx(FILES)));
  assert.deepEqual(rows.map((r) => r.name), ['Sampleton, Mika Rose', 'Sampleton, Nina'], 'the totals below are not a student');
  const { counts, unclear } = readCounts(rows[0]);
  assert.deepEqual(counts, { 'prc-or-major': 2, 'ms-hemo': 99, 'prc-dr-cord-care': 3, 'mcn-noelle-cord-care': 1, 'mcn-ballard': 1, 'psych-group-therapy': 99 });
  assert.deepEqual(unclear, [{ id: 'research', text: 'Hard bound sent in July' }]);
  assert.deepEqual(readCounts(rows[1]), { counts: {}, unclear: [{ id: 'prc-or-major', text: '45900' }] }, 'a date is not a count');
});

test('a student finds their own row with a first and a last name, in any order', async () => {
  const rows = readRows(await readSheets(xlsx(FILES))), find = (typed: string) => findRows(rows, typed).map((r) => r.name);
  assert.deepEqual(find('mika sampleton'), ['Sampleton, Mika Rose']);
  assert.deepEqual(find('MIKA S. SAMPLETÓN'), ['Sampleton, Mika Rose']);
  assert.deepEqual(find('Joy Nina Sampleton'), ['Sampleton, Nina'], 'one name can be missing in the file');
  for (const typed of ['', 'sampleton', 'sampleton sampleton', 's n', 'Sampleton Zed']) assert.deepEqual(find(typed), [], typed);
  assert.ok(sameName('Mika Sampleton', 'Sampleton, Mika Rose'));
  assert.ok(!sameName('Mika Sampleton', 'Sampleton, Nina'));
});

test('only what is missing is added, and never more than needed', () => {
  const item = (required: number, have: number) => ({ required, entries: Array(have) });
  assert.equal(toAdd(item(3, 0), 2), 2);
  assert.equal(toAdd(item(3, 2), 2), 0, 'the same file again');
  assert.equal(toAdd(item(3, 1), 99), 2);
  assert.equal(toAdd(item(2, 0), 5), 2);
  for (const odd of [undefined, null, -4, NaN, 'x', {}]) assert.equal(toAdd(item(3, 0), odd), 0);
});
