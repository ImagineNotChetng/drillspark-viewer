#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { commands, message } from '../local/schema.mjs';
import { run } from '../local/flows.mjs';
import { workspace } from '../local/storage.mjs';

const {version} = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const [command, ...args] = process.argv.slice(2);

function help() {
  console.log('DrillSpark Local ' + version + '\nnode bin/drillspark.mjs COMMAND [FILE.zip] [--root flows] [--field value ...]\n');
  for (const [name,[description, fields]] of Object.entries(commands)) {
    const flags = Object.entries(fields).filter(([key]) => key !== 'file')
      .map(([key,type]) => type.isOptional() ? '[--' + key + ' ...]' : '--' + key + ' ...');
    console.log(name + (fields.file ? ' FILE.zip ' : '') + flags.join(' ') + '\n  ' + description);
  }
  console.log('mcp --root DIR\n  Start the local stdio MCP server. DIR must exist.');
  console.log('Use --json to read a complete argument object from stdin. See LOCAL.md for examples.');
}

function fromFlags(values, positionals) {
  if (values.json) {
    if (positionals.length || Object.keys(values).length > 1) throw new Error('Pass only --root with --json.');
    return JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
  }
  if (positionals.length > 1) throw new Error('Expected one file. Quote names containing spaces.');
  if (positionals.length) values.file = positionals[0];
  for (const key of ['duration','cost','offset','limit','links']) {
    if (key in values) values[key] = JSON.parse(values[key]);
  }
  return values;
}

async function main() {
  if (!command || ['help','-h','--help'].includes(command)) return help();
  if (command === '--version') return console.log(version);
  if (command !== 'mcp' && !Object.hasOwn(commands, command)) throw new Error('Unknown command. Run help.');
  const options = {root:{type:'string'}};
  if (command !== 'mcp') {
    options.json = {type:'boolean'};
    for (const key of Object.keys(commands[command][1])) if (key !== 'file') options[key] = {type:'string'};
  }
  const {values, positionals} = parseArgs({args, options, allowPositionals:command !== 'mcp'});
  const {root, ...fields} = values;
  if (command === 'mcp') {
    const dir = workspace(root);
    const {serve} = await import('../local/mcp.mjs');
    return serve(dir, version);
  }
  const input = fromFlags(fields, positionals);
  const dir = workspace(root ?? 'flows', ['list','create'].includes(command));
  const result = run(dir, command, input);
  console.log(JSON.stringify(result, null, 2));
}

main().catch(error => {
  console.error(JSON.stringify({error:message(error)}));
  process.exitCode = 1;
});
