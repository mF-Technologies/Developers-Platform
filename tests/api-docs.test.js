const assert = require('node:assert/strict');
const fs = require('node:fs');
const {tmpdir} = require('node:os');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const {test} = require('node:test');
const zlib = require('node:zlib');
const yaml = require('js-yaml');
const {apis, publicOperationTags} = require('../openapi.config.ts');

const siteDir = path.join(__dirname, '..');
const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

test('public specs bundle nested local YAML schemas and reject external sources', async () => {
  const {prepareSpec} = await import('../scripts/prepare-api-specs.mjs');
  const root = fs.mkdtempSync(path.join(tmpdir(), 'api refs-'));
  const directory = path.join(root, 'openapi');
  const api = {spec: 'api.yaml', serverUrl: apis[0].serverUrl};
  try {
    fs.mkdirSync(path.join(directory, 'schemas'), {recursive: true});
    fs.writeFileSync(path.join(directory, api.spec), `
openapi: 3.0.0
paths: {}
components:
  schemas:
    User:
      $ref: './schemas/User.yaml'
`);
    const user = path.join(directory, 'schemas/User.yaml');
    fs.writeFileSync(user, "type: object\nproperties:\n  id:\n    $ref: './fields.yml#/Id'\n");
    fs.writeFileSync(path.join(directory, 'schemas/fields.yml'), 'Id: {type: integer}');
    const prepare = () => prepareSpec(pathToFileURL(directory + path.sep), api);
    const bundled = await prepare();
    assert.deepEqual(bundled.components.schemas.User.properties.id, {type: 'integer'});
    assert.equal(bundled.servers[0].url, api.serverUrl);

    fs.writeFileSync(path.join(root, 'outside.yaml'), 'type: string');
    for (const ref of ['../../outside.yaml', 'https://example.invalid/schema.yaml']) {
      fs.writeFileSync(user, `$ref: '${ref}'`);
      await assert.rejects(prepare);
    }
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('public references omit operator-only pages and authentication', () => {
  const webproxy = path.join(siteDir, 'generated/api/webproxy');
  const chart = path.join(siteDir, 'generated/api/realtime-chart-server');
  assert.ok(!fs.existsSync(path.join(webproxy, 'get-user-list-by-report-groups.api.mdx')));
  assert.ok(!fs.existsSync(path.join(webproxy, 'get-ae-tree.api.mdx')));
  assert.ok(!fs.existsSync(path.join(chart, 'put-instrument-tick.api.mdx')));
  assert.doesNotMatch(fs.readFileSync(path.join(webproxy, 'web-proxy.info.mdx'), 'utf8'), /superadmin/i);
});

for (const {id, spec, intro, serverUrl} of apis) {
  test(`${id}: generates an introduction and the allowed REST operations`, () => {
    const specification = yaml.load(fs.readFileSync(path.join(siteDir, 'openapi', spec), 'utf8'));
    const prepared = yaml.load(fs.readFileSync(path.join(siteDir, 'generated/openapi', spec), 'utf8'));
    const servers = [{url: serverUrl, description: 'Prod Demo'}];
    assert.deepEqual(prepared.servers, servers);
    const outputDir = path.join(siteDir, 'generated/api', id);
    assert.ok(fs.existsSync(path.join(outputDir, `${intro}.info.mdx`)));
    assert.ok(fs.existsSync(path.join(outputDir, 'sidebar.ts')));

    const expectedOperations = [];
    for (const [endpoint, operations] of Object.entries(specification.paths)) {
      for (const method of methods) {
        const operation = operations[method];
        if (operation?.tags?.some(tag => publicOperationTags.has(tag))) {
          assert.deepEqual(prepared.paths[endpoint][method], operation);
          expectedOperations.push(`${method} ${endpoint}`);
        }
      }
    }

    const generatedOperations = fs.readdirSync(outputDir)
      .filter((file) => file.endsWith('.api.mdx'))
      .map((file) => {
        const content = fs.readFileSync(path.join(outputDir, file), 'utf8');
        const frontMatter = yaml.load(content.split('---')[1]);
        const api = JSON.parse(zlib.inflateSync(Buffer.from(frontMatter.api, 'base64')).toString());
        assert.deepEqual(api.servers, servers, `${api.path} should use the Prod Demo server`);
        return `${api.method} ${api.path}`;
      });

    assert.deepEqual(generatedOperations.sort(), expectedOperations.sort());
  });
}
