// La page « Avancement » : où tu en es, cours par cours et jour par jour.
import * as M from './moteur.js';
import { plan, animerPlan } from './plan.js';
import { fil, echap } from './rendu.js';
import { fr, minutes, jourCourt, court, typo } from './commun.js';
import { courbes, calendrier, colonnes } from './graphes.js';

const quand = (du, j) => { if (!du) return ''; const n = M.ecartJours(j, du); return n <= 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : `dans ${n} j`; };

export function vueAvancement(app, el) {
  const { e, C } = app, j = M.jourDe(Date.now()), arrets = [];
  const vues = Object.keys(e.n).filter(id => !e.n[id].neuf), acq = vues.filter(id => e.n[id].a), jours = Object.keys(e.j).filter(d => e.j[d].n > 0).sort();
  const total = jours.reduce((a, d) => a + e.j[d].s, 0), cartes = jours.reduce((a, d) => a + e.j[d].n, 0), bonnes = jours.reduce((a, d) => a + e.j[d].b, 0), duAuj = M.dues(e, j).length, cachees = C.notions.size - vues.length;
  el.className = 'page avancement';

  if (!cartes) {
    el.innerHTML = typo(`<h1>Avancement</h1><p class="chapo">Rien encore : le plan est vierge. Chaque notion rencontrée y perce un trou.</p>${plan(e, C, j)}<p><a class="bouton" href="#jouer">Jouer la première carte</a></p>`);
    animerPlan(el.querySelector('.plan')); return { quitter() {} };
  }

  const parCours = C.cours.map(c => { const v = c.notions.filter(n => e.n[n.id] && !e.n[n.id].neuf), a = v.filter(n => e.n[n.id].a); return { c, v, a, n: c.notions.length }; });
  const segment = (n, t, cl) => n ? `<i class="${cl}" style="flex:${n} 0 0"></i>` : '';
  const paris = [1, 2, 3].map(p => ({ p, nom: ['', 'au hasard', 'je pense', 'sûr'][p], n: e.paris[p][0], ok: e.paris[p][1], zone: [null, [0, 50], [50, 75], [75, 100]][p] }));
  const avis = ({ p, n, ok }) => { if (n < 8) return `encore ${8 - n} pour juger`; const t = 100 * ok / n; if (p === 3) return t < 75 ? 'trop sûr : « je pense » te rapporterait plus' : 'bien vu, continue'; if (p === 2) return t > 75 ? 'trop prudent : ose « sûr »' : t < 50 ? 'trop sûr : dis « au hasard »' : 'bien réglé'; return t > 50 ? 'tu en sais plus que tu ne crois' : 'bien réglé'; };
  const surs = Object.entries(e.err).filter(([, x]) => x.p === 3).sort((a, b) => b[1].j.localeCompare(a[1].j)), autres = Object.keys(e.err).length - surs.length;

  el.innerHTML = typo(`<h1 class="sr">Avancement</h1>
  <section class="tete-avancement">
    <p class="heros"><b>${fr(acq.length)}</b><span>notion${acq.length > 1 ? 's' : ''} acquise${acq.length > 1 ? 's' : ''}<small>${fr(vues.length)} découverte${vues.length > 1 ? 's' : ''}, ${fr(cachees)} encore cachée${cachees > 1 ? 's' : ''}</small></span></p>
    <dl class="tuiles">
      <div><dt>Temps actif</dt><dd>${minutes(total)}</dd></div>
      <div><dt>Cartes</dt><dd>${fr(cartes)}</dd></div>
      <div><dt>Justesse</dt><dd>${fr(100 * bonnes / cartes)} %</dd></div>
      <div><dt>Jours d'affilée</dt><dd>${e.serie.n}<small>record ${e.serie.record}</small></dd></div>
      <div><dt>Rappels du jour</dt><dd>${duAuj}<small>${e.j[j]?.r ? `${e.j[j].r} tenu${e.j[j].r > 1 ? 's' : ''}` : ''}</small></dd></div>
    </dl>
  </section>
  ${plan(e, C, j, { titre: false })}

  <section class="bloc"><h2>Cours par cours</h2>
    <p class="cles"><span><i class="o3"></i>acquise</span><span><i class="o2"></i>découverte</span><span><i class="o0"></i>cachée</span></p>
    <div class="liste-cours">${parCours.map(({ c, v, a, n }) => `<details class="ligne-cours" data-cours="${c.id}"><summary><span class="lc-nom"><b>${echap(c.court)}</b> ${echap(c.nom)}</span><span class="jauge3" role="img" aria-label="${a.length} acquises, ${v.length} découvertes sur ${n}">${segment(a.length, n, 'o3')}${segment(v.length - a.length, n, 'o2')}${segment(n - v.length, n, 'o0')}</span><span class="lc-n">${v.length} / ${n}</span></summary>
      <div class="lc-detail">${v.length ? `<table><thead><tr><th>Notion</th><th>État</th><th class="num">Confiance</th><th>Rappel</th><th>Où relire</th></tr></thead><tbody>${v.map(x => { const y = e.n[x.id], s = M.statut(e, x.id); return `<tr><td><a href="#collection/${x.id}">${fil(x.nom)}</a></td><td><span class="etat ${s}"></span>${{ acquise: 'acquise', verte: 'sue', ambre: 'en progrès', rouge: 'fragile', grise: 'peu vue' }[s]}</td><td class="num">${fr(100 * y.c)} %</td><td>${quand(y.du, j)}</td><td class="ref">${echap(x.ref)}</td></tr>`; }).join('')}</tbody></table>` : ''}<p class="note">${n - v.length ? `${n - v.length} notion${n - v.length > 1 ? 's' : ''} encore cachée${n - v.length > 1 ? 's' : ''}. Tu ne sauras pas ${n - v.length > 1 ? 'lesquelles' : 'laquelle'}.` : 'Tout est découvert.'}</p></div></details>`).join('')}</div>
  </section>

  <section class="bloc"><h2>Découvertes et acquises</h2><div class="cadre" id="g-cumul"></div></section>
  <section class="bloc"><h2>Jours joués</h2><div class="cadre" id="g-cal"></div><p class="cles echelle"><span>0 min</span><i class="jour n0"></i><i class="jour n1"></i><i class="jour n2"></i><i class="jour n3"></i><i class="jour n4"></i><span>${2 * e.reglages.objectif} min et plus</span></p></section>
  <div class="deux">
    <section class="bloc"><h2>Justesse par jour</h2><div class="cadre" id="g-just"></div></section>
    <section class="bloc"><h2>Secondes par carte</h2><div class="cadre" id="g-vit"></div></section>
  </div>
  <div class="deux">
    <section class="bloc"><h2>Rappels à venir</h2><div class="cadre" id="g-rap"></div></section>
    <section class="bloc"><h2>Tes paris</h2><p class="note">La zone bleue est celle où ce pari rapporte le plus.</p><div class="liste-paris">${paris.map(x => `<div class="lp"><span class="lp-nom">${x.nom}</span><span class="lp-barre" role="img" aria-label="${x.nom} : ${x.n ? fr(100 * x.ok / x.n) + ' % justes sur ' + x.n : 'jamais utilisé'}, zone conseillée de ${x.zone[0]} à ${x.zone[1]} %"><i class="zone" style="left:${x.zone[0]}%;width:${x.zone[1] - x.zone[0]}%"></i>${x.n ? `<i class="val" style="width:${100 * x.ok / x.n}%"></i>` : ''}</span><span class="lp-v">${x.n ? fr(100 * x.ok / x.n) + ' %' : '–'}</span><small>${x.n ? `${fr(x.ok)} sur ${fr(x.n)} : ` : ''}${avis(x)}</small></div>`).join('')}</div></section>
  </div>

  <section class="bloc"><h2>Sûr, et faux</h2>${surs.length ? `<p class="note">Tes meilleures cartes à retravailler. Chacune disparaît après trois réussites sur trois jours.</p><ul class="liste-err">${surs.slice(0, 12).map(([q, x]) => { const h = C.questions.get(q), n = C.notions.get(x.n); return `<li><span class="le-q">${h ? fil(court(h.q.q, 150)) : 'Exercice : ' + fil(n.nom)}</span><span class="le-n">${echap(C.parCours.get(n.cours).court)} · ${fil(n.nom)} · ${jourCourt(x.j)}${x.s.length ? ` · ${x.s.length} sur 3` : ''}</span><a class="petit" href="#jouer/${x.n}">Rejouer</a></li>`; }).join('')}</ul>${surs.length > 12 ? `<p class="note">Et ${surs.length - 12} autres.</p>` : ''}` : '<p class="note">Aucune pour l\'instant.</p>'}${autres ? `<p class="note">${autres} autre${autres > 1 ? 's' : ''} erreur${autres > 1 ? 's' : ''} reviendr${autres > 1 ? 'ont' : 'a'} toute${autres > 1 ? 's' : ''} seule${autres > 1 ? 's' : ''} dans le jeu.</p>` : ''}</section>

  <details class="bloc chiffres"><summary>Voir les chiffres jour par jour</summary><div class="defile"><table><thead><tr><th>Jour</th><th class="num">Temps</th><th class="num">Cartes</th><th class="num">Justesse</th><th class="num">s / carte</th><th class="num">Flops</th><th class="num">Découvertes</th><th class="num">Acquises</th><th class="num">Rappels</th><th class="num">Missions</th></tr></thead><tbody>${[...jours].reverse().map(d => { const x = e.j[d]; return `<tr><th>${jourCourt(d)}</th><td class="num">${minutes(x.s)}</td><td class="num">${x.n}</td><td class="num">${fr(100 * x.b / x.n)} %</td><td class="num">${fr(x.ms / x.n / 1000)}</td><td class="num">${fr(x.p)}</td><td class="num">${x.neuf.length}</td><td class="num">${x.acq.length}</td><td class="num">${x.r}</td><td class="num">${x.m}</td></tr>`; }).join('')}</tbody></table></div></details>`);

  animerPlan(el.querySelector('.plan'));
  // cumul : premières rencontres, et notions acquises encore tenues aujourd'hui
  const dec = {}, or = {}; for (const d of jours) for (const id of e.j[d].neuf) if (e.n[id]) dec[id] ??= d; for (const id of acq) or[id] = e.n[id].a;
  const cumul = jours.map(d => ({ j: d, d: Object.values(dec).filter(x => x <= d).length, a: Object.values(or).filter(x => x <= d).length }));
  if (cumul.at(-1).j < j) cumul.push({ ...cumul.at(-1), j });
  arrets.push(courbes(el.querySelector('#g-cumul'), { points: cumul, titre: 'Notions découvertes et acquises au fil des jours', hauteur: 200, series: [{ nom: 'découvertes', cl: 's2', val: p => p.d }, { nom: 'acquises', cl: 's1', val: p => p.a }] }));
  const o = e.reglages.objectif, min = d => (e.j[d]?.s ?? 0) / 60;
  arrets.push(calendrier(el.querySelector('#g-cal'), { jour: j, premier: jours[0], titre: 'Minutes de jeu par jour', valeur: min, seuils: [o / 2, o, 2 * o], detail: d => { const x = e.j[d]; return x?.n ? [[minutes(x.s), 'actives'], [String(x.n), 'cartes'], [fr(100 * x.b / x.n) + ' %', 'justes']] : [['Repos', '']]; } }));
  const rec = jours.filter(d => e.j[d].n >= 5).slice(-60).map(d => ({ j: d, t: 100 * e.j[d].b / e.j[d].n, v: e.j[d].ms / e.j[d].n / 1000 }));
  const vide = id => { el.querySelector(id).innerHTML = '<p class="note">Il faut au moins cinq cartes dans une journée.</p>'; };
  if (rec.length) {
    arrets.push(courbes(el.querySelector('#g-just'), { points: rec, max: 100, titre: 'Part de réponses justes par jour, en pour cent', suffixe: ' %', series: [{ cl: 's1', val: p => p.t }] }));
    arrets.push(courbes(el.querySelector('#g-vit'), { points: rec, titre: 'Temps moyen par carte, en secondes', suffixe: ' s', series: [{ cl: 's1', val: p => p.v }] }));
  } else { vide('#g-just'); vide('#g-vit'); }
  const suite = Array.from({ length: 14 }, (_, k) => { const d = M.plusJours(j, k); return { j: d, v: Object.keys(e.n).filter(id => { const x = e.n[id].du; return x && !e.front.includes(id) && (k ? x === d : x <= d); }).length }; });
  if (suite.some(x => x.v)) arrets.push(colonnes(el.querySelector('#g-rap'), { donnees: suite, titre: 'Rappels prévus sur 14 jours', unite: 'rappels' })); else el.querySelector('#g-rap').innerHTML = '<p class="note">Les rappels commencent quand une notion est sue : le lendemain, puis à 3, 7, 21 et 45 jours.</p>';
  return { quitter() { arrets.forEach(f => f()); } };
}
