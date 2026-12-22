import assert from 'node:assert/strict';
import test from 'node:test';
import { destination, home, initialHistory, navigate } from '../src/components/computer/navigation.ts';

test('both homepage hosts stay inside the browser, including paths and fragments', () => {
  assert.deepEqual(destination('juho.page'), { href: home, internal: true });
  assert.deepEqual(destination('http://juho.page/you/'), { href: home + 'you/', internal: true });
  assert.deepEqual(destination('#demo', home + 'you/'), { href: home + 'you/#demo', internal: true });
});

test('project subdomains and unrelated hosts open externally, unsafe addresses are rejected', () => {
  for (const host of ['tldr.juho.page', 'juho.page.example.org', 'github.com', 'juho.page:8080']) {
    assert.equal(destination(host).internal, false);
  }
  for (const input of ['', 'javascript:alert(1)', 'data:text/html,test', 'https://juho.page@evil.test']) {
    assert.equal(destination(input), undefined);
  }
});

test('refresh retains forward history and new navigation replaces it', () => {
  const demo = navigate(initialHistory, home + 'you/');
  const back = navigate(demo, -1);
  const refreshed = navigate(back, 0);
  assert.equal(refreshed.index, 0);
  assert.equal(navigate(refreshed, 1).index, 1);
  assert.deepEqual(navigate(refreshed, home + '#projects').urls, [home, home + '#projects']);
  assert.equal(navigate(back, -1), back);
  assert.equal(navigate(demo, 1), demo);
  assert.deepEqual(navigate(demo, null).urls, [home]);
});
