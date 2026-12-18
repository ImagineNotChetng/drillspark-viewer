import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const checkout = fileURLToPath(new URL('../', import.meta.url));
function folder(name) {
  const path = join(checkout, name);
  mkdirSync(path, {recursive:true, mode:0o700});
  if (!lstatSync(path).isDirectory()) throw new Error('Expected a real directory for ' + name);
  return path;
}
const root = folder('flows');
const command = process.execPath;
const args = [join(checkout, 'bin', 'drillspark.mjs'), 'mcp', '--root', root];
const section = '[mcp_servers.drillspark-local]\ncommand = ' + JSON.stringify(command) +
  '\nargs = ' + JSON.stringify(args) + '\n';
const claude = JSON.stringify({mcpServers:{'drillspark-local':{type:'stdio', command, args}}}, null, 2) + '\n';

folder('.codex');
for (const [file, data] of [['.mcp.json',claude],['.codex/config.toml',section]]) {
  const path = join(checkout, file);
  const stat = lstatSync(path, {throwIfNoEntry:false});
  if (stat) {
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('Refusing to follow a link at ' + file);
    if (readFileSync(path, 'utf8') !== data) {
      console.error('Preserved existing ' + file + '. Merge the drillspark-local entry manually if needed.\n' + data);
      process.exitCode = 1;
      continue;
    }
  } else {
    writeFileSync(path, data, {mode:0o600, flag:'wx'});
  }
  console.log('Ready: ' + file);
}
console.log('Workspace: ' + root + '\nOpen this checkout in Codex or Claude Code. Review the local server when prompted.');
