// Hand-rolled RTF tokenizer: walks control words and group nesting ({ })
// ourselves so we never hand attacker-controlled RTF to a third-party parser.
const SKIP_DESTINATIONS = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'generator',
  'pict',
  'object',
  'objdata',
  'header',
  'footer',
  'footnote',
  'annotation',
  'themedata',
  'colorschememapping',
  'latentstyles',
  'datastore',
  'listtable',
  'listoverridetable',
  'rsidtbl',
  'xmlnstbl',
  'operator',
  'company',
  'wgrffmtfilter',
  'panose',
  'nonshppict',
]);

export function extractTextFromRtf(input: string): string {
  const length = input.length;
  const skipStack: boolean[] = [];
  let i = 0;
  let currentSkip = false;
  let skipNextPlainChar = 0;
  let output = '';

  while (i < length) {
    const char = input[i];

    if (char === '{') {
      skipStack.push(currentSkip);
      i++;
      continue;
    }

    if (char === '}') {
      currentSkip = skipStack.pop() ?? false;
      i++;
      continue;
    }

    if (char === '\\') {
      const next = input[i + 1];

      if (next && /[a-zA-Z]/.test(next)) {
        let j = i + 1;
        while (j < length && /[a-zA-Z]/.test(input[j])) j++;
        const word = input.slice(i + 1, j);

        const paramStart = j;
        if (input[j] === '-') j++;
        while (j < length && /[0-9]/.test(input[j])) j++;
        const param = input.slice(paramStart, j);

        if (input[j] === ' ') j++;

        if (word === 'par' || word === 'line') {
          if (!currentSkip) output += '\n';
        } else if (word === 'tab') {
          if (!currentSkip) output += '\t';
        } else if (word === 'u') {
          const code = Number(param);
          if (!currentSkip && Number.isFinite(code)) {
            output += String.fromCharCode(((code % 65536) + 65536) % 65536);
          }
          skipNextPlainChar = 1;
        } else if (SKIP_DESTINATIONS.has(word)) {
          currentSkip = true;
        }

        i = j;
        continue;
      }

      if (next === "'") {
        const hex = input.slice(i + 2, i + 4);
        const code = parseInt(hex, 16);
        if (!currentSkip && Number.isFinite(code)) {
          output += Buffer.from([code]).toString('latin1');
        }
        i += 4;
        continue;
      }

      if (next === '*') {
        currentSkip = true;
        i += 2;
        continue;
      }

      i += 2;
      continue;
    }

    if (skipNextPlainChar > 0) {
      skipNextPlainChar--;
      i++;
      continue;
    }

    if (!currentSkip) {
      output += char;
    }
    i++;
  }

  return output
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
