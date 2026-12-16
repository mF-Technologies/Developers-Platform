import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicSpecs} from './public-specs';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = resolve(process.env.PLATFORM_NEXT_DOCUMENT_DIR ?? resolve(root, '../platform-next/document'));
if (!existsSync(resolve(source, 'public-api/prepare.ts'))) {
  throw new Error('Set PLATFORM_NEXT_DOCUMENT_DIR to the platform document directory with public-api/prepare.ts.');
}

const yarn = spawnSync('yarn --version', {shell: true, cwd: source, stdio: 'ignore'});
const command = yarn.status === 0 ? 'yarn gen:public' : 'corepack yarn gen:public';
const result = spawnSync(command, {shell: true, cwd: source, stdio: 'inherit'});
if (result.status !== 0) throw new Error(`${command} failed. Check the document dependencies in ${source}.`);

// Validate the complete set before replacing any committed snapshot.
const specs = await publicSpecs(root, resolve(source, 'public-api/generated/static/openapi'));
for (const [path, content] of specs) {
  const destination = resolve(root, path);
  mkdirSync(dirname(destination), {recursive: true});
  writeFileSync(destination, content);
  console.info(`Synced ${path}`);
}
