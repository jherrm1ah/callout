const test = require('node:test'), assert = require('node:assert');
const { ipOf } = require('../server/ip'), { load } = require('../server/config');
const req = (f) => ({ headers: f == null ? {} : { 'x-forwarded-for': f }, socket: { remoteAddress: '10.0.0.1' } });

test('a made-up address in front of the real one does not count', () => {
  assert.equal(ipOf(req('1.1.1.1, 203.0.113.7')), '203.0.113.7');
  assert.equal(ipOf(req('203.0.113.7')), '203.0.113.7');
  assert.equal(ipOf(req('1.1.1.1, 203.0.113.7, 172.16.0.2'), 2), '203.0.113.7');
  assert.equal(ipOf(req()), '10.0.0.1');
});
test('without a proxy the header is ignored', () => {
  assert.equal(ipOf(req('1.1.1.1'), 0), '10.0.0.1');
  assert.equal(load({ TRUST_PROXY: '0' }).trustProxy, 0); assert.equal(load({}).trustProxy, 1);
});
