/** Enforces the 25 line function limit from CLAUDE.md. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const LIMIT = 25;

function listSources(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(folder, name));
}

function inspect(node: ts.Node, source: ts.SourceFile, failures: string[]): void {
  if (ts.isFunctionLike(node) && 'body' in node) {
    const first = source.getLineAndCharacterOfPosition(node.getStart(source)).line;
    const last = source.getLineAndCharacterOfPosition(node.end).line;
    const length = last - first + 1;
    if (length > LIMIT) failures.push(`${source.fileName}:${first + 1} is ${length} lines`);
  }
  node.forEachChild((child) => inspect(child, source, failures));
}

const failures: string[] = [];
for (const path of ['src', 'scripts', 'tests'].flatMap(listSources)) {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  inspect(source, source, failures);
}
for (const failure of failures) console.error(failure);
console.log(failures.length === 0 ? `All functions are <= ${LIMIT} lines.` : `${failures.length} too long.`);
process.exitCode = failures.length === 0 ? 0 : 1;
