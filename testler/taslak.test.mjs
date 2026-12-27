// Cihazda tutulan yarım yazılar: kişiye göre ayrılır.
import test from 'node:test'; import a from 'node:assert/strict';
import { bellek, bellekKisi } from '../src/arayuz/yardimci.js';
test('yarım yazı yalnız yazan kişiye görünür; genel kayıtlar ortaktır', () => {
  bellekKisi('ekip.E'); bellek.setItem('hub.not.i1', 'ekip notu'); bellek.setItem('hub.demo.rol', 'ekip');
  bellekKisi('link.b1'); a.equal(bellek.getItem('hub.not.i1'), null); a.equal(bellek.getItem('hub.demo.rol'), 'ekip'); bellek.setItem('hub.not.i1', 'müşteri'); bellek.removeItem('hub.not.i1');
  bellekKisi('ekip.E'); a.equal(bellek.getItem('hub.not.i1'), 'ekip notu');
});
