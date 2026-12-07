import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, filterChamps, plainText, realSkins, matchSpotlights } from './lib.js';

test('matchSpotlights maps champion ids to their newest spotlight video', () => {
  const champs = [
    { id: 'Vi', name: 'Vi' },
    { id: 'Viktor', name: 'Viktor' },
    { id: 'MonkeyKing', name: 'Wukong' },
    { id: 'Kaisa', name: "Kai'Sa" },
    { id: 'Nunu', name: 'Nunu & Willump' },
    { id: 'Ahri', name: 'Ahri' },
    { id: 'Quinn', name: 'Quinn' },
  ];
  // Newest first, as the uploads playlist returns them.
  const videos = [
    { id: 'viktorNew', title: 'Viktor Champion Spotlight | Gameplay - League of Legends' },
    { id: 'kaisa', title: 'Kai’Sa Champion Spotlight | Gameplay - League of Legends' },
    { id: 'quinn', title: 'Quinn and Valor: Champion Spotlight | Gameplay - League of Legends' },
    { id: 'nunu', title: 'Nunu & Willump Champion Spotlight | Gameplay - League of Legends' },
    { id: 'viktorOld', title: 'Viktor Champion Spotlight' },
    { id: 'wukong', title: 'Wukong Champion Spotlight' },
    { id: 'ahriTrailer', title: 'Ahri: Login Screen - League of Legends' },
    { id: 'ahri', title: 'Ahri: Champion Spotlight | Gameplay - League of Legends' },
  ];
  assert.deepEqual(matchSpotlights(videos, champs), {
    Ahri: 'ahri',
    Quinn: 'quinn',
    Viktor: 'viktorNew',
    Kaisa: 'kaisa',
    Nunu: 'nunu',
    MonkeyKing: 'wukong',
  });
});

test('parseRoute', () => {
  assert.deepEqual(parseRoute(''), { page: '', id: '', tab: '' });
  assert.deepEqual(parseRoute('#/contact'), { page: 'contact', id: '', tab: '' });
  assert.deepEqual(parseRoute('#/champion/MonkeyKing'), { page: 'champion', id: 'MonkeyKing', tab: '' });
  assert.deepEqual(parseRoute('#/champion/Ahri/builds'), { page: 'champion', id: 'Ahri', tab: 'builds' });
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

test('realSkins drops chromas, including chromas of the default skin', () => {
  const skins = [
    { num: 0, name: 'default' },
    { num: 4, name: 'Popstar Ahri' },
    { num: 8, name: 'Popstar Ahri (Amethyst)', parentSkin: 4 },
    { num: 20, name: 'Ahri (Ruby)', parentSkin: 0 },
  ];
  assert.deepEqual(realSkins(skins).map((s) => s.num), [0, 4]);
});
