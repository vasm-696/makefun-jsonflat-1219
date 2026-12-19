import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));

const needsQuote = /[",\n\r]/;
const allQuotes = /"/g;

function quoteField(text) {
  if (needsQuote.test(text)) {
    return '"' + text.replace(allQuotes, '""') + '"';
  }
  return text;
}

const columnIndex = Object.create(null);
const columnNames = [];
const flatRows = [];

function walk(obj, prefix, pairs) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];
    const path = prefix + key;
    let cell;
    if (value !== null && typeof value === 'object') {
      if (!Array.isArray(value)) {
        walk(value, path + '.', pairs);
        continue;
      }
      cell = quoteField(JSON.stringify(value));
    } else if (value === null) {
      cell = '';
    } else if (typeof value === 'string') {
      cell = quoteField(value);
    } else {
      cell = '' + value;
    }
    let id = columnIndex[path];
    if (id === undefined) {
      id = columnNames.length;
      columnIndex[path] = id;
      columnNames.push(path);
    }
    pairs.push(id, cell);
  }
}

for (let r = 0; r < rows.length; r++) {
  const pairs = [];
  walk(rows[r], '', pairs);
  flatRows.push(pairs);
}

const sortedNames = columnNames.slice().sort();
const rank = new Array(columnNames.length);
for (let i = 0; i < sortedNames.length; i++) {
  rank[columnIndex[sortedNames[i]]] = i;
}

const lines = [];
const header = new Array(sortedNames.length);
for (let i = 0; i < sortedNames.length; i++) {
  header[i] = quoteField(sortedNames[i]);
}
lines.push(header.join(','));

const outCells = new Array(sortedNames.length);
for (let r = 0; r < flatRows.length; r++) {
  const pairs = flatRows[r];
  outCells.fill('');
  for (let i = 0; i < pairs.length; i += 2) {
    outCells[rank[pairs[i]]] = pairs[i + 1];
  }
  lines.push(outCells.join(','));
}

writeFileSync(
  outDir + '/' + name.replace(/\.in$/, '.out'),
  lines.join('\n') + '\n'
);
