import { test } from 'node:test';
import assert from 'node:assert/strict';
import { svgoOptimizer } from 'astro/config';

test('scoped dependency overrides preserve SVG style resolution', async () => {
  const optimizer = svgoOptimizer();
  for (const selector of ['.dot', 'g circle', 'g > circle', 'circle:first-child', 'circle,rect',
    'circle:nth-child(odd)', 'g:has(.dot)', '[title="a b"]']) {
    const input = `<svg xmlns="http://www.w3.org/2000/svg"><style>${selector}{fill:red}</style><g><circle title="a b" class="dot" r="10"/></g></svg>`;
    const output = await optimizer.optimize(input, 'fixture.svg');
    assert.match(output, /<circle [^>]*style="fill:red"/, selector);
  }
});
