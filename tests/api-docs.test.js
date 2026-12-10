const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const zlib = require('node:zlib');
const yaml = require('js-yaml');
const {apis, publicOperationTags} = require('../openapi.config.ts');

const siteDir = path.join(__dirname, '..');
const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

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
