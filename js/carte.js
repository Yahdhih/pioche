// Une question à l'écran : affichage, clavier, souris, correction.
// La carte ne connaît ni les points ni l'état ; elle rend « part » (0 à 1) et « pari » (1 à 3).
import { rendre, fil, ligneCode, echap } from './rendu.js';
import { hollerith } from './plan.js';
import { son } from './son.js';
import { lireReponse, bonNombre, bonTexte } from './saisie.js';

export const PARIS = { 1: ['au hasard', '+10'], 2: ['je pense', '+20 / −10'], 3: ['sûr', '+30 / −40'] };
const nombreFr = x => String(x).replace('.', ',').replace('-', '−');

const grand = matchMedia('(pointer: fine)');

export class Carte {
  // options : melange (fonction), entete, numero, pari (bool), chrono, sansRetour, joker(), surValider(resultat)
  constructor(q, o) {
    this.q = q; this.o = o; this.phase = 'question'; this.debut = performance.now(); this.pause = 0; this.choix = null;
    const m = o.melange;
    if (q.type === 'choix' || q.type === 'multi') { this.options = q.options.length === 2 && /^(oui|non|accepté|refusé)$/.test(q.options[0].t) ? [...q.options].sort((a, b) => /^(oui|accepté)$/.test(a.t) ? -1 : 1) : m(q.options); this.coches = new Set(); }
    if (q.type === 'vf') this.options = [{ t: 'Vrai', ok: q.vrai }, { t: 'Faux', ok: !q.vrai }];
    if (q.type === 'ordre') { do this.items = m(q.etapes.map((t, i) => ({ t, i }))); while (this.items.every((x, i) => x.i === i)); this.suite = []; }
    if (q.type === 'paires') { this.gauche = m(q.paires.map((p, i) => ({ t: p[0], i }))); this.droite = m(q.paires.map((p, i) => ({ t: p[1], i }))); this.liens = new Map(); this.courant = 0; }
    this.el = document.createElement('article'); this.el.className = 'carte'; this.el.dataset.cours = o.cours;
    this.el.innerHTML = `<header class="carte-tete"><span class="carte-code">${echap(o.entete)}</span><span class="carte-nature">${echap(o.nature || '')}</span>${hollerith(o.numero || '')}</header>
      <div class="carte-corps"><div class="enonce">${rendre(q.q)}</div>${q.fig ? `<div class="figure">${q.fig}</div>` : ''}<div class="reponses"></div><div class="retour" aria-live="polite"></div></div>
      <div class="carte-pied"></div>`;
    this.zone = this.el.querySelector('.reponses'); this.pied = this.el.querySelector('.carte-pied'); this.retour = this.el.querySelector('.retour');
    this.dessiner(); this.dessinerPied();
    this.zone.addEventListener('click', ev => this.clic(ev)); this.pied.addEventListener('click', ev => this.clicPied(ev));
  }

  temps() { return performance.now() - this.debut - this.pause; }

  // --- la zone de réponse -------------------------------------------------------------------
  dessiner() {
    const q = this.q, z = this.zone, fini = this.phase === 'corrige';
    if (['choix', 'multi', 'vf'].includes(q.type)) {
      const court = this.options.every(o => o.t.replace(/[$`\\]/g, '').length < 26);
      z.className = 'reponses options' + (court ? ' courtes' : '');
      z.innerHTML = (q.type === 'multi' && !fini ? '<p class="aide">Plusieurs réponses. Coche tout ce qui est juste.</p>' : '') + this.options.map((o, i) => {
        const pris = q.type === 'multi' ? this.coches.has(i) : this.choix === i;
        const cl = ['option', pris ? 'prise' : '', this.retirees?.has(i) ? 'retiree' : '', fini && !this.o.sansRetour ? (o.ok ? 'bonne' : pris ? 'mauvaise' : 'eteinte') : ''].join(' ');
        return `<button type="button" class="${cl}" data-i="${i}" ${fini || this.retirees?.has(i) ? 'disabled' : ''} aria-pressed="${pris}"><span class="touche">${i + 1}</span><span class="texte">${fil(o.t)}</span>${fini && !this.o.sansRetour && (o.ok || pris) ? `<span class="marque-rep">${o.ok ? (q.type === 'multi' && !pris ? 'oubliée' : 'juste') : 'faux'}</span>` : ''}</button>`;
      }).join('');
    } else if (q.type === 'nombre' || q.type === 'texte') {
      z.className = 'reponses saisie';
      if (!z.firstChild) {
        z.innerHTML = `<label class="champ"><span class="sr">Ta réponse</span><input type="text" ${q.type === 'nombre' ? 'inputmode="decimal"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${q.type === 'nombre' ? 'un nombre' : 'ta réponse'}">${q.u ? `<span class="unite">${echap(q.u)}</span>` : ''}</label>${q.type === 'nombre' ? '<button type="button" class="signe" aria-label="Changer le signe">±</button>' : ''}<button type="button" class="poser">Poser</button><p class="aide illisible" role="status"></p>`;
        this.champ = z.querySelector('input'); this.champ.addEventListener('input', () => { z.querySelector('.illisible').textContent = ''; if (this.phase === 'pari') { this.phase = 'question'; this.dessinerPied(); } });
        if (grand.matches) requestAnimationFrame(() => this.champ.focus({ preventScroll: true }));
      }
      this.champ.readOnly = fini; z.classList.toggle('posee', this.phase !== 'question');
      if (fini && !this.o.sansRetour) { z.classList.add(this.part === 1 ? 'bonne' : 'mauvaise'); if (this.part !== 1) z.insertAdjacentHTML('beforeend', `<span class="solution">Réponse : <strong>${q.type === 'nombre' ? nombreFr(q.rep) + (q.u ? ' ' + echap(q.u) : '') : fil('`' + q.acceptes[0] + '`')}</strong></span>`); }
    } else if (q.type === 'ordre') {
      z.className = 'reponses ordre';
      const bon = [...this.items].sort((a, b) => a.i - b.i);
      z.innerHTML = `<ol class="rangee">${(fini && !this.o.sansRetour ? bon : this.suite.map(k => this.items[k])).map((x, k) => { const mien = fini ? this.items[this.suite[k]] : x; return `<li class="${fini && !this.o.sansRetour ? (mien === x ? 'bonne' : 'mauvaise') : ''}"><span class="texte">${fil(x.t)}</span></li>`; }).join('')}</ol>` +
        (fini ? '' : `<p class="aide">${this.suite.length ? 'Ensuite ?' : 'Quelle est la première étape ?'}</p><div class="options">${this.items.map((x, i) => this.suite.includes(i) ? '' : `<button type="button" class="option" data-i="${i}"><span class="touche">${i + 1}</span><span class="texte">${fil(x.t)}</span></button>`).join('')}</div>`);
    } else if (q.type === 'paires') {
      z.className = 'reponses paires';
      z.innerHTML = `<div class="gauches">${this.gauche.map((g, i) => { const d = this.liens.get(i), ok = d !== undefined && this.droite[d].i === g.i; return `<button type="button" class="paire ${i === this.courant && !fini ? 'courante' : ''} ${d !== undefined ? 'liee' : ''} ${fini && !this.o.sansRetour ? (ok ? 'bonne' : 'mauvaise') : ''}" data-g="${i}" ${fini ? 'disabled' : ''}><span class="texte">${fil(g.t)}</span><span class="lien">${fini && !this.o.sansRetour ? fil(q.paires[g.i][1]) : d !== undefined ? fil(this.droite[d].t) : i === this.courant ? '?' : ''}</span></button>`; }).join('')}</div>` +
        (fini ? '' : `<p class="aide">À quoi correspond <strong>${this.courant < this.gauche.length ? fil(this.gauche[this.courant].t) : '…'}</strong> ?</p><div class="options courtes">${this.droite.map((d, i) => `<button type="button" class="option ${[...this.liens.values()].includes(i) ? 'prise' : ''}" data-i="${i}"><span class="touche">${i + 1}</span><span class="texte">${fil(d.t)}</span></button>`).join('')}</div>`);
    } else if (q.type === 'bug') {
      z.className = 'reponses bug';
      z.innerHTML = `<p class="aide">${fini ? '' : 'Clique sur la ligne, ou tape son numéro.'}</p><div class="code lignes">${q.code.map((l, i) => `<button type="button" class="ligne ${this.choix === i ? 'prise' : ''} ${fini && !this.o.sansRetour ? (q.fautes.includes(i) ? 'bonne' : this.choix === i ? 'mauvaise' : '') : ''}" data-i="${i}" ${fini ? 'disabled' : ''}><span class="no">${i + 1}</span><code>${ligneCode(l) || ' '}</code></button>`).join('')}</div>`;
    } else if (q.type === 'recite') {
      z.className = 'reponses recite';
      z.innerHTML = this.phase === 'question' ? `<label><span class="aide">Dis-le à voix haute, ou écris-le. Puis compare.</span><textarea rows="3" placeholder="facultatif"></textarea></label><button type="button" class="montrer">Comparer</button>` : `${this.note ? `<p class="ma-note">${echap(this.note)}</p>` : ''}<ul class="points">${q.points.map(p => `<li>${fil(p)}</li>`).join('')}</ul>`;
      if (this.phase === 'question' && grand.matches) requestAnimationFrame(() => z.querySelector('textarea')?.focus({ preventScroll: true }));
    }
  }

  // --- le pied : pari, validation, suite --------------------------------------------------------
  dessinerPied() {
    if (this.phase === 'corrige') return;
    if (this.q.type === 'recite') { this.pied.innerHTML = this.phase === 'question' ? '' : `<p class="invite">Honnêtement ?</p><div class="paris">${[['raté', 0], ['à moitié', 0.5], ['tout y est', 1]].map(([t, p], i) => `<button type="button" class="pari" data-part="${p}"><span class="touche">${i + 1}</span><span>${t}</span></button>`).join('')}</div>`; return; }
    if (!this.o.pari) { this.pied.innerHTML = this.q.type === 'multi' || ['nombre', 'texte'].includes(this.q.type) ? `<div class="paris"><button type="button" class="pari seul" data-p="0"><span class="touche">⏎</span><span>Valider</span></button></div>` : ''; return; }
    const pret = this.phase === 'pari';
    this.pied.innerHTML = `<p class="invite">${pret ? 'Tu paries combien ?' : '&nbsp;'}</p><div class="paris${pret ? '' : ' attente-pari'}">${[1, 2, 3].map(p => `<button type="button" class="pari" data-p="${p}" ${pret ? '' : 'disabled'}><span class="touche">${p}</span><span>${PARIS[p][0]}</span><small>${PARIS[p][1]}</small></button>`).join('')}</div>`;
  }

  pret() { if (!this.o.pari) return; this.phase = 'pari'; this.dessinerPied(); }
  clic(ev) {
    if (this.phase === 'corrige') return;
    const b = ev.target.closest('button'); if (!b) return;
    if (b.classList.contains('poser')) return this.poser();
    if (b.classList.contains('signe')) { const c = this.champ; c.value = /^\s*[-−]/.test(c.value) ? c.value.replace(/^\s*[-−]/, '') : '-' + c.value; c.dispatchEvent(new Event('input')); return c.focus(); }
    if (b.classList.contains('montrer')) return this.montrer();
    if (b.dataset.g !== undefined) { this.courant = +b.dataset.g; this.liens.delete(this.courant); this.phase = 'question'; this.dessiner(); return this.dessinerPied(); }
    if (b.dataset.i !== undefined) this.choisir(+b.dataset.i);
  }
  clicPied(ev) {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.part !== undefined) return this.valider(2, +b.dataset.part);
    if (b.dataset.p !== undefined) { if (b.dataset.p === '0' && this.champ && !this.lisible()) return; this.valider(+b.dataset.p); }
  }
  choisir(i) {
    const t = this.q.type;
    if (t === 'multi') { this.coches.has(i) ? this.coches.delete(i) : this.coches.add(i); this.phase = this.o.pari && this.coches.size ? 'pari' : 'question'; son('perfore'); this.dessiner(); return this.dessinerPied(); }
    if (t === 'ordre') { if (this.suite.includes(i) || i >= this.items.length) return; this.suite.push(i); if (this.suite.length === this.items.length - 1) this.suite.push(this.items.findIndex((_, k) => !this.suite.includes(k))); son('perfore'); this.dessiner(); if (this.suite.length === this.items.length) this.o.pari ? this.pret() : this.valider(0); return; }
    if (t === 'paires') {
      if (i >= this.droite.length || this.courant >= this.gauche.length) return;
      for (const [g, d] of this.liens) if (d === i) this.liens.delete(g);
      this.liens.set(this.courant, i); son('perfore');
      const libre = this.gauche.findIndex((_, k) => !this.liens.has(k));
      if (this.liens.size === this.gauche.length - 1 && libre >= 0) { const d = this.droite.findIndex((_, k) => ![...this.liens.values()].includes(k)); this.liens.set(libre, d); }
      this.courant = this.liens.size === this.gauche.length ? this.gauche.length : this.gauche.findIndex((_, k) => !this.liens.has(k));
      this.dessiner(); if (this.liens.size === this.gauche.length) this.o.pari ? this.pret() : this.valider(0); else { this.phase = 'question'; this.dessinerPied(); }
      return;
    }
    const n = t === 'bug' ? this.q.code.length : this.options.length;
    if (i >= n || this.retirees?.has(i)) return;
    this.choix = i; son('perfore');
    if (!this.o.pari) return this.valider(0);
    this.phase = 'pari'; this.dessiner(); this.dessinerPied();
  }
  // Une saisie qu'on ne sait pas lire ne coûte rien : on le dit, et on attend.
  lisible() {
    const t = this.champ.value.trim(), u = this.q.u;
    if (t && (this.q.type !== 'nombre' || !Number.isNaN(lireReponse(t, u)))) return true;
    if (t) this.zone.querySelector('.illisible').textContent = `Je ne lis pas ce nombre. ${u ? `L'unité est déjà écrite (${u}) : tape` : 'Tape'} seulement le nombre, par exemple 0,5 ou 1/2 ou 2^10.`;
    this.champ.focus(); return false;
  }
  poser() { if (!this.lisible()) return; if (!this.o.pari) return this.valider(0); this.champ.blur(); this.phase = 'pari'; this.dessiner(); this.dessinerPied(); }
  montrer() { this.note = this.zone.querySelector('textarea')?.value.trim(); this.phase = 'pari'; this.dessiner(); this.dessinerPied(); }
  annuler() {
    if (this.phase === 'corrige') return;
    if (this.q.type === 'ordre' && this.suite.length) { if (this.suite.length === this.items.length) this.suite.pop(); this.suite.pop(); }
    else if (this.q.type === 'paires' && this.liens.size) { if (this.liens.size === this.gauche.length) this.liens.delete([...this.liens.keys()].pop()); const g = [...this.liens.keys()].pop(); if (g !== undefined) { this.liens.delete(g); this.courant = g; } else this.courant = 0; }
    else if (['nombre', 'texte'].includes(this.q.type)) { this.phase = 'question'; this.dessiner(); this.dessinerPied(); return this.champ.focus(); }
    else { this.choix = null; }
    this.phase = 'question'; this.dessiner(); this.dessinerPied();
  }

  calculerPart() {
    const q = this.q;
    if (q.type === 'choix' || q.type === 'vf') return +!!this.options[this.choix]?.ok;
    if (q.type === 'multi') { const n = this.options.length; const j = this.options.filter((o, i) => o.ok === this.coches.has(i)).length; return j === n ? 1 : Math.max(0, (j / n - 0.4) / 0.6) * 0.9; }
    if (q.type === 'nombre') return +bonNombre(lireReponse(this.champ.value, q.u), q);
    if (q.type === 'texte') return +bonTexte(this.champ.value, q);
    if (q.type === 'ordre') { const j = this.suite.filter((k, i) => this.items[k].i === i).length; return j === this.items.length ? 1 : j / this.items.length * 0.9; }
    if (q.type === 'paires') { const j = [...this.liens].filter(([g, d]) => this.gauche[g].i === this.droite[d].i).length; return j / this.gauche.length; }
    if (q.type === 'bug') return +q.fautes.includes(this.choix);
    return 0;
  }
  valider(pari, part) {
    if (this.phase === 'corrige') return;
    const ms = this.temps(); this.part = part ?? this.calculerPart(); this.phase = 'corrige'; this.pari = pari;
    this.champ?.blur(); if (this.champ) this.champ.readOnly = true;
    this.el.classList.add('corrigee', this.o.sansRetour ? 'muette' : this.part >= 1 ? 'juste' : this.part >= 0.6 ? 'presque' : 'fausse');
    this.dessiner(); this.o.surValider({ part: this.part, pari, ms, note: this.note });
  }
  retirerDeux() { const f = this.options.map((o, i) => o.ok ? -1 : i).filter(i => i >= 0); this.retirees = new Set(this.o.melange(f).slice(0, Math.min(2, f.length - 1))); if (this.retirees.has(this.choix)) { this.choix = null; this.phase = 'question'; this.dessinerPied(); } this.dessiner(); }

  // --- clavier : rend vrai si la touche a servi ---------------------------------------------------------
  touche(ev) {
    if (this.phase === 'corrige') return false;
    const saisie = ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement, k = ev.key;
    // Sur un clavier AZERTY, les chiffres du haut demandent Maj : on lit la touche elle-même.
    const chiffre = /^\d$/.test(k) ? k : /^Digit(\d)$/.exec(ev.code)?.[1], n = +(chiffre ?? 0);
    if (ev.target instanceof HTMLTextAreaElement) { if (k === 'Enter' && (ev.metaKey || ev.ctrlKey)) { this.montrer(); return true; } return false; }
    if (saisie) {
      if (k === 'Enter') { this.poser(); return true; }
      if (this.q.type === 'nombre' && chiffre && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !/[\d\-/.,^]/.test(k)) { const c = this.champ; c.setRangeText(chiffre, c.selectionStart, c.selectionEnd, 'end'); c.dispatchEvent(new Event('input', { bubbles: true })); return true; }
      return false;
    }
    if (k === 'Backspace' || k === 'Escape') { this.annuler(); return true; }
    if (this.q.type === 'recite') { if (this.phase === 'question') { if (k === 'Enter') { this.montrer(); return true; } return false; } if (n >= 1 && n <= 3) { this.valider(2, [0, 0.5, 1][n - 1]); return true; } return false; }
    if (this.phase === 'pari' && this.q.type !== 'multi') { if (n >= 1 && n <= 3) { this.valider(n); return true; } if (k === 'Enter') { this.valider(2); return true; } return false; }
    if (this.q.type === 'multi') {
      if (k === 'Enter' && this.coches.size) { if (!this.o.pari) { this.valider(0); return true; } this.pariMulti = true; this.pied.querySelector('.invite').textContent = 'Tu paries combien ?'; this.el.classList.add('parie'); return true; }
      if (n && this.pariMulti && n <= 3) { this.valider(n); return true; }
      if (n && n <= this.options.length) { this.pariMulti = false; this.el.classList.remove('parie'); this.choisir(n - 1); return true; }
      return false;
    }
    if (this.q.type === 'vf' && /^[vf]$/i.test(k)) { this.choisir(k.toLowerCase() === 'v' ? 0 : 1); return true; }
    if (n) { this.choisir(n - 1); return true; }
    return false;
  }
}
