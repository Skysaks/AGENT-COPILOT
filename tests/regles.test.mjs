// Moteur local : capture, dates, examen, recherche dans les sources et trames, sans navigateur.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../src/js/${f}.js`, import.meta.url), 'utf8');
const ctx = vm.createContext({ document: { querySelector() {}, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, requestAnimationFrame() {} });
vm.runInContext(`${['01-consignes', '02-utilitaires', '04-etat', '13-regles-locales'].map(lire).join('\n')}
globalThis.C = { S, EVALS, REFERENCES, SOURCE_EXEMPLE, lireNote, dateCitee, questionLocale, chercherSources, trameLocale };`, ctx);
const C = ctx.C;
const suite = (graine) => () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };

test('une note devient contact, prospect, fait rapporté et tâche datée', () => {
  const r = C.lireNote("Appel avec Karim Benali, directeur sportif de l'AS Garonne. Il cherche un latéral gauche pour janvier. Vu Sacha Morel, milieu de 17 ans. Rappeler Karim Benali demain.");
  assert.deepEqual([r.contacts[0].name, r.contacts[0].role, r.contacts[0].org], ['Karim Benali', 'Directeur sportif', 'AS Garonne']);
  assert.deepEqual([r.prospects[0].name, r.prospects[0].age_info], ['Sacha Morel', 'mineur']);
  assert.equal(r.facts[0].status, 'RUMOUR');
  assert.ok(r.tasks[0].due);
});

test('le parent d’un mineur devient le contact, jamais le joueur', () => {
  const r = C.lireNote('Discussion avec le père de Noah Diallo, attaquant, 16 ans.');
  assert.deepEqual([r.contacts[0].name, r.prospects[0].name, r.prospects[0].age_info], ['Père de Noah Diallo', 'Noah Diallo', 'mineur']);
  assert.ok(r.open_questions.some((q) => /représentants légaux/.test(q)));
});

test('aucune donnée de santé n’est extraite', () => {
  const r = C.lireNote('Leo Garcia est attaquant. Leo Garcia s’est blessé au genou.');
  assert.equal(r.sensitive_flag, true);
  assert.doesNotMatch(JSON.stringify(r), /genou|bless/);
});

test('les dates relatives et écrites sont comprises', () => {
  const base = '2026-12-24'; // un jeudi
  for (const [texte, attendu] of [['demain', '2026-12-25'], ['après-demain', '2026-12-26'], ['jeudi', '2026-12-31'], ['mardi', '2026-12-29'], ['dans 3 semaines', '2027-01-14'], ['le 12/01', '2027-01-12'], ['le 45/13', null], ['un jour', null]]) {
    assert.equal(C.dateCitee(texte, base), attendu, texte);
  }
});

test('chaque question d’examen cite la source mot pour mot et n’a qu’une bonne réponse', () => {
  for (let g = 1; g <= 200; g++) {
    const q = C.questionLocale({ text: C.SOURCE_EXEMPLE }, '', [], suite(g));
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4, q.options.join(' | '));
    assert.ok(q.answer >= 0 && q.answer < 4);
    assert.ok(C.SOURCE_EXEMPLE.includes(q.quote));
    const article = C.SOURCE_EXEMPLE.slice(0, C.SOURCE_EXEMPLE.indexOf(q.quote)).match(/Article \d+/g).pop();
    assert.equal(q.reference, article);
  }
});

test('un texte sans articles ne produit pas de question', () => {
  assert.equal(C.questionLocale({ text: 'Un texte libre, sans découpage, qui parle de 3 choses.' }), null);
});

test('la recherche renvoie le bon article, ou rien', () => {
  const src = [{ title: 'Exemple', text: C.SOURCE_EXEMPLE }];
  assert.equal(C.chercherSources('Un agent peut-il représenter le joueur et le club acheteur ?', src)[0].ref, 'Article 4');
  assert.equal(C.chercherSources('Quelle météo ?', src).length, 0);
});

test('une offre incomplète liste ce qui manque et n’est jamais acceptée', () => {
  const t = C.trameLocale('offre', '', 'On propose 8 000 € brut par mois. Réponse avant vendredi.');
  assert.match(t, /MISSING TERMS[\s\S]*Durée du contrat/);
  assert.match(t, /ne rien accepter/);
});

test('chaque cas du banc d’essai a sa réponse de référence', () => {
  for (const c of C.EVALS) assert.match(C.REFERENCES[c.id], /NEXT BEST ACTION/);
});
