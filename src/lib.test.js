import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, filterChamps, plainText } from './lib.js';

test('parseRoute', () => {
  assert.deepEqual(parseRoute(''), { page: '', id: '' });
  assert.deepEqual(parseRoute('#/contact'), { page: 'contact', id: '' });
  assert.deepEqual(parseRoute('#/champion/MonkeyKing'), { page: 'champion', id: 'MonkeyKing' });
});

test('filterChamps matches name or id, and role', () => {
  const champs = [
    { id: 'MonkeyKing', name: 'Wukong', tags: ['Fighter', 'Tank'] },
    { id: 'Ahri', name: 'Ahri', tags: ['Mage', 'Assassin'] },
  ];
  assert.equal(filterChamps(champs, 'wuk', '').length, 1);
  assert.equal(filterChamps(champs, 'monkey', '').length, 1);
  assert.equal(filterChamps(champs, '', 'Mage')[0].id, 'Ahri');
  assert.equal(filterChamps(champs, 'ahri', 'Tank').length, 0);
});

test('plainText strips tags and keeps line breaks', () => {
  assert.equal(plainText('Deals <magicDamage>50</magicDamage> damage.<br><br>Heals.'), 'Deals 50 damage.\n\nHeals.');
});
