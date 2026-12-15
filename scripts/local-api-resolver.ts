import {realpathSync} from 'node:fs';
import {isAbsolute, sep} from 'node:path';
import {BaseResolver} from '@redocly/openapi-core';

export class LocalApiResolver extends BaseResolver {
  private readonly root: string;

  constructor(directory: string) {
    super();
    this.root = realpathSync(directory) + sep;
  }

  override async loadExternalRef(ref: string) {
    if (!isAbsolute(ref) || ref.startsWith('\\\\') || ref.startsWith('//')) {
      throw new Error('Only local OpenAPI references are supported');
    }
    const file = realpathSync(ref);
    if (!file.startsWith(this.root) || !/\.ya?ml$/i.test(file)) {
      throw new Error('Expected a YAML reference inside openapi/');
    }
    return super.loadExternalRef(file);
  }
}
