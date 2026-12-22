export function tokenize(line: string, partial = false) {
  const tokens: { value: string; operator: boolean; start: number }[] = [];
  let value = '', quote = '', start = -1;
  function flush() {
    if (start >= 0) tokens.push({ value, operator: false, start });
    value = '';
    start = -1;
  }
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (!quote && /\s/.test(ch)) flush();
    else if (!quote && '|>&'.includes(ch)) {
      flush();
      const double = ch === '>' && line[i + 1] === '>';
      tokens.push({ value: double ? '>>' : ch, operator: true, start: i });
      if (double) i++;
    } else {
      if (start < 0) start = i;
      if (ch === '\\' && quote !== "'") {
        if (++i === line.length && !partial) throw Error('Incomplete escape');
        value += line[i] ?? '';
      } else if (ch === quote) quote = '';
      else if (!quote && (ch === '"' || ch === "'")) quote = ch;
      else value += ch;
    }
  }
  if (quote && !partial) throw Error('Unclosed quote');
  if (partial && start < 0) start = line.length;
  flush();
  return tokens;
}

export function parse(line: string) {
  const tokens = tokenize(line);
  const background = tokens.at(-1)?.operator && tokens.at(-1)?.value === '&';
  if (background) tokens.pop();
  let redirect: { file: string; append: boolean } | undefined;
  const pipeline: string[][] = [[]];
  for (const [i, token] of tokens.entries()) {
    if (!token.operator) pipeline.at(-1)!.push(token.value);
    else if (token.value === '|') pipeline.push([]);
    else if (token.value.startsWith('>') && i === tokens.length - 2 && !tokens[i + 1].operator) {
      redirect = { file: tokens[i + 1].value, append: token.value === '>>' };
      break;
    } else throw Error('Unexpected ' + token.value);
  }
  if (pipeline.some(args => !args[0])) throw Error('Expected a command');
  if (background && pipeline[0][0] !== 'sleep') throw Error('Only sleep supports &');
  return { pipeline, redirect, background: !!background };
}
