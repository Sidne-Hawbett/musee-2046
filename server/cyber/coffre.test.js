import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerJeton, normaliser, ouvrir, sceller, verifierJeton, vigenere } from './coffre.js';

const RAPIDE = 1000; // itérations réduites pour les tests uniquement

test('normaliser ignore casse, accents et espaces', () => {
  assert.equal(normaliser('  éLan   vital '), 'ELAN VITAL');
});

test('la bonne réponse ouvre le coffre, toute autre échoue', async () => {
  const coffre = await sceller('Boussole', { souvenir: 'test' }, RAPIDE);
  assert.deepEqual(await ouvrir(' boussole ', coffre), { souvenir: 'test' });
  assert.equal(await ouvrir('boussola', coffre), null);
  assert.equal(await ouvrir('', coffre), null);
});

test('un coffre modifié est refusé (intégrité GCM)', async () => {
  const coffre = await sceller('Boussole', { souvenir: 'test' }, RAPIDE);
  const octets = Buffer.from(coffre.donnees, 'base64');
  octets[0] ^= 1;
  assert.equal(await ouvrir('Boussole', { ...coffre, donnees: octets.toString('base64') }), null);
});

test('aucune trace de la réponse dans le coffre scellé', async () => {
  const coffre = await sceller('Boussole', { souvenir: 'x' }, RAPIDE);
  assert.ok(!JSON.stringify(coffre).toUpperCase().includes('BOUSSOLE'));
});

test('jeton : valide pour son niveau seulement', () => {
  const jeton = creerJeton(1, 'secret');
  assert.ok(verifierJeton(jeton, 1, 'secret'));
  assert.ok(!verifierJeton(jeton, 2, 'secret'));
});

test('jeton falsifié ou signé avec un autre secret : refusé', () => {
  const jeton = creerJeton(1, 'secret');
  const [, exp, sig] = jeton.split('.');
  assert.ok(!verifierJeton(`2.${exp}.${sig}`, 2, 'secret'));
  assert.ok(!verifierJeton(creerJeton(1, 'autre'), 1, 'secret'));
  assert.ok(!verifierJeton('1.9999999999999.AAAA', 1, 'secret'));
  assert.ok(!verifierJeton(undefined, 1, 'secret'));
});

test('jeton expiré : refusé', () => {
  const jeton = creerJeton(1, 'secret', 0);
  assert.ok(!verifierJeton(jeton, 1, 'secret'));
});

test('Vigenère : aller-retour', () => {
  const chiffre = vigenere('Le mot est boussole', 'phare');
  assert.notEqual(chiffre, 'LE MOT EST BOUSSOLE');
  assert.equal(vigenere(chiffre, 'PHARE', -1), 'LE MOT EST BOUSSOLE');
});
