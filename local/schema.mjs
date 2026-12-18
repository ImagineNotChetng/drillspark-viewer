import { z } from 'zod';
import { shapes } from '../src/edit.js';
import { validName } from './storage.mjs';

const fileName = type => z.string().refine(name => validName(name, type), 'Invalid workspace filename');
const file = fileName('zip').describe('Markdown ZIP name in the local workspace, e.g. sales.zip');
const page = z.string().min(1).max(200).optional().describe('Level ID. Defaults to root.');
const id = z.string().min(1).max(200).describe('Step ID from flow_read, not its name or row number');
const title = z.string().trim().min(1).max(4096);
const revision = z.string().regex(/^[0-9a-f]{64}$/).describe('Current revision from the last read or write');
const amount = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable().optional();
const properties = {
  group: z.string().max(512).optional().describe('Group name. Empty string ungroups the step.'),
  shape: z.enum(shapes).optional(),
  duration: amount.describe('Minutes per run. Use null to clear.'),
  cost: amount.describe('Cost per run. Use null to clear.'),
  note: z.string().max(65536).optional().describe('Multiline note. Empty string clears it.'),
};
const link = z.strictObject({
  to:id, label:z.string().max(4096).optional(),
  arrow:z.enum(['-->','==>','-.->','---','===','-.-','<-->','<==>','<-.->']).optional(),
});
const read = {file, page};
const write = {...read, id, revision:revision.optional()};

export const commands = {
  list: ['List local ZIP and Markdown inputs in the configured workspace.', {}],
  read: ['Read one level or one step, with IDs, links, groups, work details and revision.', {
    ...read, id:id.optional(), offset:z.number().int().min(0).max(500).optional(),
    limit:z.number().int().min(1).max(500).optional(),
  }],
  create: ['Create a new ZIP with one named step. Never replaces a file.', {file, name:title, ...properties}],
  import: ['Normalize a Markdown, Mermaid or ZIP source to a separate new ZIP. Preserves the original.', {
    file, source:fileName('source').describe('Input .md, .mermaid, .mmd or .zip name'),
  }],
  add: ['Insert a step relative to id, inheriting its group unless specified. Returns the new step ID.', {
    ...write, name:title, position:z.enum(['before','after','parallel']).optional().describe('Defaults to after'),
    label:z.string().max(4096).optional().describe('Condition for the new outgoing branch from its parent'),
    ...properties,
  }],
  update: ['Change only supplied step properties. If supplied, links replaces ALL outgoing links.', {
    ...write, name:title.optional(), ...properties,
    links:z.array(link).max(800).optional().describe('Full replacement, [] disconnects outgoing edges'),
  }],
  child: ['Create a subflow under id. Name specifies the first step inside it.', {...write, name:title}],
  delete: ['Preview removal of one step and its descendants. Show impact to the user. Only repeat with confirm after authorization.', {
    ...write, confirm:revision.optional().describe('Confirmation token from the preview for exactly this deletion'),
  }],
  analyze: ['Rank the longest and costliest recorded steps at a level, flag missing data. No path totals.', {
    ...read, limit:z.number().int().min(1).max(50).optional(),
  }],
  html: ['Write a new standalone editable HTML including all steps and notes. Never replaces a file.', {
    file, output:fileName('html').describe('New .html filename in the same workspace'),
  }],
};

export const edits = new Set(['update','add','child','delete']);
export function schema(command, mcp = false) {
  if (!Object.hasOwn(commands, command)) throw new Error('Unknown command. Run help.');
  const shape = commands[command][1];
  return z.strictObject(mcp && edits.has(command) ? {...shape, revision} : shape);
}

export function message(error) {
  if (error instanceof z.ZodError) return error.issues.map(i => i.path.join('.') + ' ' + i.message).join(', ');
  if (error.code === 'ENOENT') return 'Missing file or directory. Check --root and file names. For HTML run npm run build.';
  if (error.code === 'EEXIST') return 'The destination already exists. Choose a new filename.';
  if (error.code) return 'Local operation failed (' + error.code + ').';
  return error.message || 'Operation failed.';
}
