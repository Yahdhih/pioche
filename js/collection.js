// La collection : une carte par notion rencontrée, le reste face cachée. Et les éclats, et les machines.
import * as M from './moteur.js';
import { DIRE } from './plan.js';
import { fil, echap } from './rendu.js';
import { fr, jourLong, doux, typo } from './commun.js';
import { MACHINES, TYPES_MISSION } from './textes.js';

export function vueCollection(app, el, param) {
  const { e, C } = app; el.className = 'page collection';
  const vue = id => e.n[id] && !e.n[id].neuf;
  if (param && C.notions.has(param) && vue(param)) return fiche(app, el, C.notions.get(param));

  const total = Object.keys(e.n).filter(vue).length, niv = M.niveauDe(e.max);
  el.innerHTML = typo(`<h1>Collection</h1><p class="chapo">${total ? `${fr(total)} carte${total > 1 ? 's' : ''} retournée${total > 1 ? 's' : ''} sur ${C.notions.size}. Les autres restent face cachée jusqu'à ce que le hasard te les donne.` : 'Toutes les cartes sont encore face cachée. La première se retourne après ta première réponse.'}</p>
  ${total > 12 ? `<nav class="sauts" aria-label="Aller à un cours">${C.cours.map(c => `<button type="button" data-cours="${c.id}" aria-label="${echap(c.nom)}">${echap(c.court)}</button>`).join('')}</nav>` : ''}
  ${C.cours.map(c => { const v = c.notions.filter(n => vue(n.id)), k = c.notions.length - v.length; return `<section class="bloc paquet-cours" data-cours="${c.id}"><h2>${echap(c.nom)} <small>${v.length} / ${c.notions.length}</small></h2><div class="etal">${v.map(n => `<a class="mini ${M.statut(e, n.id)}" href="#collection/${n.id}"><span class="mini-code">${echap(c.court)} ${String(n.rang + 1).padStart(2, '0')}</span><strong>${fil(n.nom)}</strong><span class="mini-etat"><i class="etat ${M.statut(e, n.id)}"></i>${fr(100 * e.n[n.id].c)} %</span></a>`).join('')}${k ? `<span class="mini dos" aria-label="${k} cachées"><b>?</b><span>${k} cachée${k > 1 ? 's' : ''}</span></span>` : ''}</div></section>`; }).join('')}
  <section class="bloc"><h2>Éclats <small>${e.eclats.length} / ${app.eclats.length}</small></h2>${e.eclats.length ? `<ul class="eclats">${[...e.eclats].reverse().filter(i => app.eclats[i]).map(i => `<li data-cours="${app.eclats[i].c}"><span class="mini-code">${echap(C.parCours.get(app.eclats[i].c)?.court ?? '')}</span>${fil(app.eclats[i].t)}</li>`).join('')}</ul>` : '<p class="note">De petites histoires vraies, cachées dans les coffres.</p>'}</section>
  <section class="bloc"><h2>Machines <small>${niv + 1} / ${MACHINES.length}</small></h2><ol class="machines">${MACHINES.map(([nom, an, txt], i) => i <= niv ? `<li class="${i === niv ? 'actuelle' : ''}"><b>${nom}</b><span>${an}</span><p>${fil(txt)}</p></li>` : i === niv + 1 ? `<li class="cachee"><b>?</b><span>à ${fr(M.NIVEAUX[i])} flops</span></li>` : '').join('')}</ol></section>`);
  el.querySelector('.sauts')?.addEventListener('click', ev => { const id = ev.target.closest('button')?.dataset.cours; if (id) el.querySelector(`.paquet-cours[data-cours="${id}"]`).scrollIntoView({ behavior: doux.matches ? 'instant' : 'smooth', block: 'start' }); });
  return { quitter() {} };
}

function fiche(app, el, n) {
  const { e, C } = app, x = e.n[n.id], c = C.parCours.get(n.cours), j = M.jourDe(Date.now()), s = M.statut(e, n.id), ms = C.missions.filter(m => m.notions.includes(n.id) && e.missions[m.id]?.e === 'faite'), reste = C.missions.filter(m => m.notions.includes(n.id) && !e.missions[m.id]).length;
  const q = n.questions.filter(q => e.q[q.id]).length;
  el.innerHTML = typo(`<p class="retour-lien"><a href="#collection">Collection</a></p>
  <article class="carte fiche" data-cours="${n.cours}"><header class="carte-tete"><span class="carte-code">${echap(c.court)}</span><span class="carte-nature">${echap(c.nom)}</span></header><div class="carte-corps">
    <h1>${fil(n.nom)}</h1><p class="une">${fil(n.une)}</p><p class="casse"><b>Ça casse quand</b> ${fil(n.casse)}</p><p class="source"><span>${/p\. \d/.test(n.ref) ? 'Pages du fichier PDF' : ''}</span><span>${echap(n.ref)}</span></p></div></article>
  <dl class="tuiles">
    <div><dt>État</dt><dd class="mot"><i class="etat ${s}"></i>${DIRE[s].split(' :')[0]}</dd></div><div><dt>Confiance</dt><dd>${fr(100 * x.c)} %</dd></div><div><dt>Réponses</dt><dd>${x.b}<small>justes sur ${x.k}</small></dd></div><div><dt>Questions vues</dt><dd>${q}<small>sur ${n.questions.length}</small></dd></div>
    <div><dt>Rappel</dt><dd class="mot">${x.du ? (x.du <= j ? 'aujourd\'hui' : jourLong(x.du)) : 'en cours'}</dd></div></dl>
  <p class="actions"><a class="bouton" href="#jouer/${n.id}">Une question dessus</a>${reste ? `<a class="bouton second" href="#missions/${n.id}">Une mission dessus</a>` : ''}</p>
  ${ms.length ? `<section class="bloc"><h2>Missions faites</h2><ul class="simple">${ms.map(m => `<li>${m.type === 'pdf' ? fil(m.titre) : `<a href="${echap(m.url)}" target="_blank" rel="noopener noreferrer">${fil(m.titre)}</a>`} <span class="note">${TYPES_MISSION[m.type]}, ${m.min} min, ${echap(m.de)}</span></li>`).join('')}</ul></section>` : ''}`);
  return { quitter() {} };
}
