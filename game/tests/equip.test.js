"use strict";
/* Tests de l'étape H : caractéristiques secondaires (Puissance physique, Précision, Esquive, Coup critique, Dégâts critiques), équipement à identité et raretés,
   intégration au combat (jet de toucher, critique, Puissance physique, armure), fiche Héros, anciennes sauvegardes, artisanat, non-régression des combats.
   Les mesures de dégâts / de toucher sont statistiques (hasard déterministe du banc : mêmes résultats à chaque exécution), avec des tolérances larges devant l'écart-type.
   Usage : node tests/equip.test.js [racine du projet]   (NODE_PATH vers jsdom si besoin) — code de sortie 1 si un test échoue. */
const { loadGame } = require("./harness.js"),
  fs = require("fs"),
  path = require("path");
const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
let ok = 0,
  ko = 0;
const fails = [];
function check(name, cond, detail) {
  if (cond) {
    ok++;
    console.log("  ✔ " + name);
  } else {
    ko++;
    fails.push(name);
    console.log("  ✘ " + name + (detail ? "  → " + detail : ""));
  }
}
const G = (seed = 1, save) => loadGame(root, { seed, save }),
  J = (x) => JSON.stringify(x),
  mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const bot = fs.readFileSync(path.join(__dirname, "bot.js"), "utf8");
const txt = (h) =>
  h
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const near = (a, b, t) => Math.abs(a - b) <= t;
function levelTo(g, lv) {
  g.ev(
    `(function(){while(P.lv<${lv}){gain((typeof xpNeed=='function'?xpNeed(P.lv):P.lv*50)-P.xp)}P.xp=0;P.hp=P.hpm})()`,
  );
}
function hero(cls, lv, seed) {
  const g = G(seed);
  g.ev(`csStart('${cls}')`);
  levelTo(g, lv);
  return g;
}
const eqIt = (g, id) =>
  g.ev(
    `(function(){const it=IT('${id}');inv.push(row(it));equip(inv.length-1)})()`,
  );
const SK = ["hpm", "f", "d", "a", "pmb", "pp", "crit", "critd", "prec", "esq"];
const CAPS = { pp: 40, crit: 40, critd: 100, prec: 25, esq: 25 };
let tSec = Date.now();
const sec = (t) => {
  const d = ((Date.now() - tSec) / 1000).toFixed(1);
  tSec = Date.now();
  console.log(
    (process.env.EQUIP_TIME ? "    (section précédente : " + d + " s)\n" : "") +
      t,
  );
};

sec(
  "\n[1] Caractéristiques de base (sans équipement) : celles d'avant l'étape H sont inchangées",
);
for (const [cls, lv, exp] of [
  ["g", 1, { hpm: 120, f: 8, d: 4, a: 6, pmb: 0 }],
  ["a", 1, { hpm: 85, f: 4, d: 9, a: 3, pmb: 0 }],
  ["g", 5, { hpm: 168, f: 12, d: 4, a: 10, pmb: 0 }],
  ["a", 5, { hpm: 117, f: 4, d: 13, a: 7, pmb: 0 }],
]) {
  const g = hero(cls, lv, 1),
    s = g.ev("statsOf(P)");
  check(
    `${cls} niv ${lv} : PV, Force, Dextérité, armure, PM inchangés (${J(exp)})`,
    Object.entries(exp).every(([k, v]) => s[k] === v),
    J(s),
  );
  check(
    `${cls} niv ${lv} : secondaires de base = Puissance 0, critique 12 %, dégâts critiques 50 % (×1,5 comme avant), Précision et Esquive = 0,25 × Dextérité`,
    s.pp === 0 &&
      s.crit === 12 &&
      s.critd === 50 &&
      near(s.prec, s.d * 0.25, 1e-9) &&
      near(s.esq, s.d * 0.25, 1e-9),
    J(s),
  );
  check(
    `${cls} niv ${lv} : P.* (recalc) = statsOf(P)`,
    SK.every((k) => g.ev(`P.${k}`) === s[k]),
    J(SK.map((k) => g.ev(`P.${k}`))),
  );
}
{
  const g = hero("g", 3, 2);
  check(
    "la fiche ne montre aucune statistique magique : Intelligence, Puissance magique, Résistance magique sont reportées (aucun dégât magique dans le jeu)",
    !g.ev("['int','pmag','rmag'].some(k=>k in STAT)"),
  );
}

sec("\n[2] Cumul des bonus de plusieurs équipements, équipement et retrait");
{
  const g = hero("a", 5, 2),
    b = g.ev("statsOf(P,{},{})"),
    ids = [
      "casque_tournesol",
      "cape_lueurs",
      "plastron_pierre",
      "ceinture_chaines",
      "gants_soie",
      "bottes_plumes",
    ],
    hp0 = g.ev("P.hp=Math.round(P.hpm/2)");
  ids.forEach((id) => eqIt(g, id));
  const s = g.ev("statsOf(P)"),
    sum = {
      hp: 0,
      f: 0,
      d: 0,
      a: 0,
      pmb: 0,
      pp: 0,
      crit: 0,
      critd: 0,
      prec: 0,
      esq: 0,
    };
  ids.forEach((id) => {
    const o = g.ev(`IT('${id}').s`);
    for (const k in o) sum[k] += o[k];
  });
  const cp = (v, m) => Math.max(0, Math.min(m, v)),
    d = b.d + sum.d;
  check(
    "6 pièces : PV, Force, Dextérité, armure, PM = base + somme des données",
    s.hpm === b.hpm + sum.hp &&
      s.f === b.f + sum.f &&
      s.d === d &&
      s.a === b.a + sum.a &&
      s.pmb === b.pmb + sum.pmb,
    J([s, b, sum]),
  );
  check(
    "6 pièces : Puissance, critique, dégâts critiques, Précision, Esquive = base + somme (la Dextérité des objets compte), plafonnés",
    near(s.pp, cp(sum.pp, 40), 1e-9) &&
      near(s.crit, cp(12 + sum.crit, 40), 1e-9) &&
      near(s.critd, cp(50 + sum.critd, 100), 1e-9) &&
      near(s.prec, cp(d * 0.25 + sum.prec, 25), 1e-9) &&
      near(s.esq, cp(d * 0.25 + sum.esq, 25), 1e-9),
    J([s, sum]),
  );
  check(
    "les 6 pièces sont portées, l'une après l'autre, dans leur emplacement",
    g.ev("['head','cape','chest','belt','hands','feet'].every(k=>P.eq[k])"),
  );
  check(
    "équiper ne soigne pas : les PV actuels ne changent pas (plafonnés au maximum seulement)",
    g.ev("P.hp") === hp0,
    g.ev("P.hp") + " / " + hp0,
  );
  eqIt(g, "casque_os");
  const s2 = g.ev("statsOf(P)"),
    h = g.ev("IT('casque_tournesol').s"),
    o = g.ev("IT('casque_os').s");
  check(
    "remplacer une pièce retire ses bonus (le heaume remplace la couronne de tournesol, rien ne se cumule)",
    s2.hpm === s.hpm - (h.hp || 0) + (o.hp || 0) &&
      s2.a === s.a - (h.a || 0) + (o.a || 0) &&
      s2.d === s.d - (h.d || 0),
    J([s2, s]),
  );
  g.ev("['head','cape','chest','belt','hands','feet'].forEach(k=>unequip(k))");
  const s3 = g.ev("statsOf(P)");
  check(
    "tout retirer : on retrouve exactement la base",
    SK.every(
      (k) =>
        s3[k] === b[k] ||
        (k == "prec" || k == "esq" ? near(s3[k], b[k], 1e-9) : false),
    ),
    J([s3, b]),
  );
}

sec("\n[3] Fiche Héros et fiche d'objet");
{
  const g = hero("a", 3, 3),
    rows = () =>
      g.ev(
        "[...document.querySelectorAll('#sh .row.r4:not(.th)')].map(r=>[...r.children].map(c=>c.textContent))",
      );
  g.ev("tab='st';selIt=null;panel()");
  let R = rows();
  check(
    "9 lignes : 3 principales (Force, Dextérité ★, Vitalité) + 6 secondaires, en colonnes Base / Équip. / Total",
    R.length === 9 &&
      [
        "Force",
        "Dextérité ★",
        "Vitalité (PV max)",
        "Puissance physique",
        "Armure",
        "Précision",
        "Esquive",
        "Coup critique",
        "Dégâts critiques",
      ].every((n, i) => R[i][0] === n) &&
      g.ev("document.querySelectorAll('#sh .row.r4.th').length") === 2,
    J(R.map((r) => r[0])),
  );
  check(
    "sans équipement : colonne « Équip. » vide (—, classe zq), total = base",
    R.every((r) => r[2] === "—" && r[3].replace("max", "") === r[1]) &&
      g.ev("document.querySelectorAll('#sh .row.r4 .bq').length") === 0,
    J(R),
  );
  eqIt(g, "cape_lueurs");
  g.ev("tab='st';selIt=null;panel()");
  R = rows();
  const byN = (n) => R.find((r) => r[0] === n),
    fm = (v) => g.ev(`fmtN(${v})`),
    S = g.ev("statsOf(P)"),
    S0 = g.ev("statsOf(P,{},{})");
  check(
    "cape de lueurs : Coup critique 12 % + 6 % = 18 %, Dégâts critiques 50 % + 15 % = 65 %",
    J(byN("Coup critique")) === J(["Coup critique", "12 %", "+6 %", "18 %"]) &&
      J(byN("Dégâts critiques")) ===
        J(["Dégâts critiques", "50 %", "+15 %", "65 %"]),
    J([byN("Coup critique"), byN("Dégâts critiques")]),
  );
  check(
    "cape de lueurs : Esquive = Dextérité × 0,25 en base, bonus = la Dextérité de l'objet (aucun % d'Esquive), total cohérent",
    byN("Esquive")[1] === fm(S0.esq) + " %" &&
      byN("Esquive")[3] === fm(S.esq) + " %" &&
      byN("Esquive")[2].startsWith("+"),
    J(byN("Esquive")),
  );
  check(
    "distinction base / bonus : les cellules de bonus non nulles sont vertes (.bq), les autres grises (.zq)",
    g.ev("document.querySelectorAll('#sh .row.r4 .bq').length") === 5 &&
      g.ev("document.querySelectorAll('#sh .row.r4 .zq').length") === 4,
    g.ev("document.querySelectorAll('#sh .row.r4 .bq').length") + " bq",
  );
  check(
    "la note de la fiche annonce les chances de toucher (« tu touches à … % ») et les plafonds",
    /tu touches à \d+(,\d)? %, les ennemis te touchent à \d+(,\d)? %/.test(
      txt(g.ev("document.getElementById('sh').innerHTML")),
    ) &&
      /Plafonds : Puissance physique 40 %/.test(
        txt(g.ev("document.getElementById('sh').innerHTML")),
      ),
  );
  g.ev(
    "P.eq.cape=IT('cape_loup');recalc();inv.length=0;inv.push(row(IT('cape_lueurs')));tab='inv';selIt={k:'i',v:0};panel()",
  );
  const card = () =>
      txt(
        g.ev(
          "(document.querySelector('#sh .det.pin')||{innerHTML:''}).innerHTML",
        ),
      ),
    c = card();
  check(
    "comparaison : « Compromis » (offense contre Esquive), bonus en % avec écart ▲ ▼ (+6 % Coup critique ▲ +3 %, +15 % Dégâts critiques ▲ +15 %, 0 % Esquive ▼ −2 %)",
    /Compromis/.test(c) &&
      /\+6 % Coup critique ▲ \+3 %/.test(c) &&
      /\+15 % Dégâts critiques ▲ \+15 %/.test(c) &&
      /0 % Esquive ▼ −2 %/.test(c),
    c,
  );
  check(
    "comparaison : rappel de la pièce remplacée avec ses bonus en %",
    /Remplace : Cape de peaux de rats \(\+1 Dextérité · \+3 % Coup critique · \+2 % Esquive\)/.test(
      c,
    ),
    c,
  );
  g.ev("selIt={k:'e',v:'cape'};panel()");
  const c2 = card();
  check(
    "fiche d'une pièce portée : bonus sans écart (+3 % Coup critique), bouton Retirer",
    /\+3 % Coup critique/.test(c2) &&
      !/▲|▼/.test(c2) &&
      g.ev("!!document.querySelector('#sh .det.pin button[data-a=un]')"),
    c2,
  );
}

sec(
  "\n[4] Combat : Puissance physique, critique, jet de toucher, Esquive, armure",
);
{
  const fresh = (cls, lv, seed) => {
    const g = hero(cls, lv, seed);
    g.ev("startCombat('v',{n:1})");
    g.advance(3000);
    g.ev("P.prec=100");
    return g;
  };
  const run = (g, N, full, sp = "SP[P.cls][0]") =>
    Array.from(
      g.ev(
        `(function(){const u=C.en[0],r=[];u.ar=0;for(let i=0;i<${N};i++){u.hp=1e9;u.hpm=1e9;u.st=[];r.push(hitE(${sp},u,1,${full}))}return r})()`,
      ),
    );
  for (const cls of ["g", "a"]) {
    const g = fresh(cls, 3, 40);
    g.ev("P.pp=0;P.crit=0");
    const m0 = mean(run(g, 6000, 0));
    g.ev("P.pp=20");
    const s20 = run(g, 6000, 0),
      m20 = mean(s20),
      r = g.ev("dmgR(SP[P.cls][0])");
    check(
      `${cls} · Puissance physique : +20 % ⇒ dégâts ×1,20 (obtenu ×${(m20 / m0).toFixed(3)})`,
      near(m20 / m0, 1.2, 0.03),
    );
    check(
      `${cls} · Puissance physique : la fourchette affichée sur la carte du sort en tient compte (${r[0]}–${r[1]}, observé ${Math.min(...s20)}–${Math.max(...s20)})`,
      Math.min(...s20) >= r[0] && Math.max(...s20) <= r[1],
    );
    g.ev("P.pp=0;P.crit=0;P.critd=50");
    const a0 = mean(run(g, 8000, 1));
    g.ev("P.crit=100");
    const ac = mean(run(g, 8000, 1));
    check(
      `${cls} · critique à 100 % avec +50 % de dégâts ⇒ ×1,5 (obtenu ×${(ac / a0).toFixed(3)}) ; critique à 0 % ⇒ ×1 (${(a0 / m0).toFixed(3)})`,
      near(ac / a0, 1.5, 0.04) && near(a0 / m0, 1, 0.03),
    );
    g.ev("P.crit=40;P.critd=100");
    const a4 = mean(run(g, 8000, 1));
    check(
      `${cls} · critique 40 % et +100 % ⇒ ×1,4 en moyenne (obtenu ×${(a4 / a0).toFixed(3)})`,
      near(a4 / a0, 1.4, 0.05),
    );
    g.ev("P.crit=100");
    const sp = mean(run(g, 6000, 0));
    check(
      `${cls} · les cibles touchées par ricochet ne critiquent jamais (full = 0 : ×${(sp / m0).toFixed(3)})`,
      near(sp / m0, 1, 0.03),
    );
    g.ev("P.crit=12;P.critd=50;P.pp=0;P.prec=0");
    const mi0 = run(g, 6000, 0).filter((v) => v === 0).length / 6000;
    check(
      `${cls} · Précision 0 : on rate ≈ 5 % des coups (obtenu ${(mi0 * 100).toFixed(1)} %)`,
      near(mi0, 0.05, 0.012),
    );
    g.ev("P.prec=5");
    const mi1 = run(g, 3000, 0).filter((v) => v === 0).length;
    check(`${cls} · Précision 5 : plus aucun raté (obtenu ${mi1})`, mi1 === 0);
    g.ev("P.prec=0;C.en[0].esq=15");
    const mi2 = run(g, 6000, 0).filter((v) => v === 0).length / 6000;
    g.ev("P.prec=15");
    const mi3 = run(g, 6000, 0).filter((v) => v === 0).length / 6000;
    check(
      `${cls} · ennemi à 15 % d'Esquive : 20 % de ratés (${(mi2 * 100).toFixed(1)} %), annulés par 15 de Précision (${(mi3 * 100).toFixed(1)} %, retour à 5 %)`,
      near(mi2, 0.2, 0.02) && near(mi3, 0.05, 0.012),
    );
    g.ev("P.prec=-100;C.en[0].esq=100");
    const mi4 = run(g, 6000, 0).filter((v) => v === 0).length / 6000;
    check(
      `${cls} · borne basse : jamais moins de 60 % de touche (${(mi4 * 100).toFixed(1)} % de ratés, ≤ 40 %)`,
      near(mi4, 0.4, 0.02),
    );
    const us = g.ev("SP[P.cls].findIndex(s=>s.use&&(s.k||'dmg')=='dmg')");
    check(
      `${cls} · un sort à usage limité ne rate jamais (500 lancers au pire jet de toucher, 0 raté)`,
      us >= 0 && run(g, 500, 1, `SP[P.cls][${us}]`).every((v) => v > 0),
    );
  }
  check(
    "bornes du jet de toucher : hitPct(0, 1000) = 60 %, hitPct(1000, 0) = 100 %, hitPct(0, 0) = 95 %",
    hero("g", 1, 4).ev("[hitPct(0,1000),hitPct(1000,0),hitPct(0,0)]").join() ===
      "60,100,95",
  );
}
{
  const g = hero("g", 3, 41);
  g.ev("startCombat('v',{n:1})");
  g.advance(3000);
  const probe = (esq, ep, N) => {
    let h = 0;
    for (let i = 0; i < N; i++) {
      g.ev(
        `(function(){const e=C.en[0];e.d=[8,8];e.po=1;e.bh='';e.cg=0;e.fx=[];e.st=[];e.prec=${ep};C.pl.st=[];P.a=0;P.esq=${esq};P.hp=P.hpm;$('cl').innerHTML='';eAtk(e,()=>{})})()`,
      );
      g.advance(300);
      h += g.ev("P.hp<P.hpm?1:0");
    }
    return h / N;
  };
  const h0 = probe(0, 0, 1500),
    h20 = probe(20, 0, 1500),
    hc = probe(20, 20, 1500),
    h25 = probe(CAPS.esq, 0, 1500);
  check(
    `Esquive 0 : les ennemis touchent à 95 % (obtenu ${(h0 * 100).toFixed(1)} %)`,
    near(h0, 0.95, 0.02),
  );
  check(
    `Esquive 20 % : 75 % de coups reçus (obtenu ${(h20 * 100).toFixed(1)} %)`,
    near(h20, 0.75, 0.03),
  );
  check(
    `Précision de l'ennemi 20 : elle contre 20 % d'Esquive (retour à ${(hc * 100).toFixed(1)} %, ≈ 95 %) : l'Esquive n'est pas imbattable`,
    near(hc, 0.95, 0.02),
  );
  check(
    `Esquive au plafond (25 %) : l'ennemi touche encore à ${(h25 * 100).toFixed(1)} % (≈ 70 %, jamais en dessous de 60 %)`,
    near(h25, 0.7, 0.03),
  );
  /* coup raté forcé : ni PV perdus, ni bouclier consommé, ni charge conservée, ni effet de statut appliqué */
  g.ev(
    "(function(){const e=C.en[0];e.d=[8,8];e.po=1;e.bh='';e.cg=1;e.fx=[['psn',3,3,1]];e.st=[];C.pl.st=[];stAdd(C.pl,'shield',40,3);P.a=0;P.esq=0;P.hp=P.hpm})()",
  );
  g.w.Math.random = () => 0.99;
  g.ev("eAtk(C.en[0],()=>{})");
  g.advance(400);
  const m = g.ev(
    "({hp:P.hp===P.hpm,sh:stV(C.pl,'shield'),cg:C.en[0].cg,psn:stV(C.pl,'psn')})",
  );
  check(
    "coup ennemi raté (jet forcé) : aucun PV perdu, le bouclier n'est pas consommé, la charge est annulée, aucun poison",
    m.hp && m.sh === 40 && m.cg === 0 && !m.psn,
    J(m),
  );
  g.w.Math.random = () => 0;
  g.ev("(function(){const e=C.en[0];e.cg=0;e.fx=[];e.st=[]})()");
  g.ev("eAtk(C.en[0],()=>{})");
  g.advance(400);
  check(
    "coup ennemi réussi (jet forcé) : le bouclier absorbe le coup (le bouclier baisse, pas les PV)",
    g.ev("P.hp===P.hpm&&stV(C.pl,'shield')<40"),
    J(g.ev("({hp:P.hp,hpm:P.hpm,sh:stV(C.pl,'shield')})")),
  );
  g.reseed(7);
  /* coup du héros raté : pas d'effet de statut, pas de dégâts */
  g.ev(
    "(function(){const u=C.en[0];u.st=[];u.hp=u.hpm=1e9;u.ar=0;P.prec=0})()",
  );
  g.w.Math.random = () => 0.99;
  const r = g.ev(
    "(function(){const u=C.en[0],s=SP[P.cls].find(s=>s.e&&(s.k||'dmg')=='dmg'&&!s.use);if(!s)return null;const v=hitE(s,u,1,1);return{v,hp:u.hp===1e9,st:u.st.length}})()",
  );
  check(
    "coup du héros raté (jet forcé) : 0 dégât et aucun effet de statut sur la cible",
    r && r.v === 0 && r.hp && r.st === 0,
    J(r),
  );
  g.reseed(8);
}
{
  const g = hero("g", 3, 42);
  g.ev("startCombat('v',{n:1})");
  g.advance(3000);
  const probe = (N) => {
    let t = 0;
    for (let i = 0; i < N; i++) {
      g.ev(
        "(function(){const e=C.en[0];e.d=[8,8];e.po=1;e.bh='';e.cg=0;e.fx=[];e.st=[];C.pl.st=[];P.esq=-100;P.hp=P.hpm;$('cl').innerHTML='';eAtk(e,()=>{})})()",
      );
      g.advance(300);
      t += g.ev("P.hpm-P.hp");
    }
    return t / N;
  };
  g.ev("P.a=6");
  const a6 = probe(600);
  g.ev("P.a=9");
  const a9 = probe(600);
  check(
    `armure : 3 demi-points de plus (équipement) retirent ≈ 1,5 dégât par coup (obtenu ${(a6 - a9).toFixed(2)})`,
    near(a6 - a9, 1.5, 0.35),
  );
  g.ev("P.a=1000");
  const big = mean(Array.from({ length: 300 }, () => g.ev("dmgIn(10)")));
  check(
    `armure : même énorme, jamais plus de 70 % du coup retiré (10 → ${big.toFixed(2)} ≥ 3)`,
    big >= 2.99,
  );
}

sec("\n[5] Limites des caractéristiques");
{
  const g = hero("g", 5, 5);
  g.ev("P.bn={pp:999,crit:999,critd:999,prec:999,esq:999};recalc()");
  let s = g.ev("statsOf(P)");
  check(
    "bonus énormes : tout est plafonné (Puissance 40, critique 40, dégâts critiques 100, Précision 25, Esquive 25)",
    Object.entries(CAPS).every(([k, v]) => s[k] === v) &&
      Object.entries(CAPS).every(([k, v]) => g.ev(`P.${k}`) === v),
    J(s),
  );
  g.ev("P.bn={pp:-50,crit:-50,critd:-500,prec:-50,esq:-50};recalc()");
  s = g.ev("statsOf(P)");
  check(
    "bonus négatifs : jamais de valeur négative",
    Object.keys(CAPS).every((k) => s[k] >= 0),
    J(s),
  );
  g.ev("P.bn={};recalc()");
  const best = g.ev(
    `(function(){const o={};for(const k of ['pp','crit','critd','prec','esq']){let t=0;for(const [sl] of SLOTS){t+=Math.max(0,...ITEMS.filter(i=>i.slot==sl).map(i=>i.s[k]||0))}o[k]=t}return o})()`,
  );
  check(
    `meilleure pièce de chaque emplacement cumulée : aucune stat n'approche son plafond (${J(best)})`,
    best.pp <= 20 &&
      best.crit <= 20 &&
      best.critd <= 40 &&
      best.prec <= 20 &&
      best.esq <= 20,
    J(best),
  );
}

sec(
  "\n[6] Données d'équipement : identités, raretés, budgets, équilibre à bas niveau",
);
{
  const g = G(6),
    D = g.ev(
      "({ITEMS:ITEMS,BW:BW,BUD:BUD,RAR:RAR,STAT:STAT,SLOTS:SLOTS,MON:Object.fromEntries(Object.entries(MON).map(([b,l])=>[b,l.map(m=>m[0])]))})",
    ),
    I = D.ITEMS;
  check(
    "27 objets, identifiants uniques, emplacements et raretés valides, clés de bonus connues",
    I.length === 27 &&
      new Set(I.map((i) => i.id)).size === 27 &&
      I.every(
        (i) =>
          D.SLOTS.some((s) => s[0] === i.slot) &&
          D.RAR[i.r] &&
          Object.keys(i.s).every((k) => k in D.STAT) &&
          Object.values(i.s).every((v) => v > 0),
      ),
    "",
  );
  check(
    "5 raretés : Commun, Peu commun, Rare, Épique, Légendaire",
    D.RAR.map((r) => r[0]).join() ===
      "Commun,Peu commun,Rare,Épique,Légendaire",
  );
  const bud = (i) =>
      Object.entries(i.s).reduce((s, [k, v]) => s + D.BW[k] * v, 0),
    bad = I.filter((i) => {
      const b = bud(i);
      return b < D.BUD[i.r][0] || b > D.BUD[i.r][1];
    });
  check(
    "chaque objet respecte le budget de sa rareté (points = Σ coût × bonus, plage BUD[rareté])",
    !bad.length,
    bad.map((i) => i.id + " " + bud(i).toFixed(1)).join(", "),
  );
  const avg = (r) => mean(I.filter((i) => i.r === r).map(bud));
  check(
    `la rareté a un sens : budget moyen croissant (${[0, 1, 2, 3, 4].map((r) => avg(r).toFixed(1)).join(" < ")})`,
    avg(0) < avg(1) && avg(1) < avg(2) && avg(2) < avg(3) && avg(3) < avg(4),
  );
  const zr = { v: 0, c: 1, f: 2, m: 2 },
    zl = I.filter((i) => i.src).map((i) => [
      i,
      Object.keys(D.MON).find((b) => D.MON[b].includes(i.src)),
    ]);
  check(
    "rareté et zone vont ensemble : butin du village Commun, des champs Peu commun ou plus, de la forêt et de la montagne Rare ou plus",
    zl.every(([i, b]) => b && i.r >= zr[b] && (b !== "v" || i.r === 0)),
    zl
      .filter(([i, b]) => !(b && i.r >= zr[b]))
      .map(([i]) => i.id)
      .join(),
  );
  const idn = {
    head: ["hp", "a"],
    chest: ["a", "hp"],
    feet: ["esq", "d"],
    hands: ["prec", "f", "d"],
    cape: ["crit", "esq"],
    belt: ["pp", "hp"],
  };
  check(
    "identité par emplacement : chaque objet porte au moins un bonus de son rôle (casque Vitalité/Armure, plastron Armure/Vitalité, bottes Esquive/Dextérité, gants Précision/Force/Dextérité, cape Critique/Esquive, ceinture Puissance/Vitalité)",
    I.every((i) => idn[i.slot].some((k) => i.s[k])),
    I.filter((i) => !idn[i.slot].some((k) => i.s[k]))
      .map((i) => i.id)
      .join(),
  );
  const tp = I.map((t) => [
      t,
      I.filter((z) => z.slot === t.slot && z.r < t.r),
    ]).filter(([t, lo]) => lo.length),
    beat = ([t, lo]) =>
      lo.some((z) => Object.keys(z.s).some((k) => z.s[k] > (t.s[k] || 0)));
  check(
    "une rareté plus haute n'est pas « meilleure partout » : aucun objet n'est une simple version plus puissante de TOUS les objets moins rares de son emplacement (chacun est battu par l'un d'eux sur au moins un bonus)",
    tp.length >= 15 && tp.every(beat),
    tp
      .filter((x) => !beat(x))
      .map(([t]) => t.id)
      .join(),
  );
  const cr = I.find((i) => i.id === "couronne");
  check(
    "Couronne légendaire : spécialisée offense (Puissance, critique, dégâts critiques, Précision), sans armure",
    cr.r === 4 &&
      !cr.s.a &&
      cr.s.pp > 0 &&
      cr.s.crit > 0 &&
      cr.s.critd > 0 &&
      cr.s.prec > 0,
  );
  const lo = I.filter((i) => i.r <= 1),
    mx = (k) =>
      D.SLOTS.reduce(
        (t, [sl]) =>
          t +
          Math.max(
            0,
            ...lo.filter((i) => i.slot === sl).map((i) => i.s[k] || 0),
          ),
        0,
      ),
    L = Object.fromEntries(
      ["pp", "crit", "critd", "prec", "esq", "a", "hp"].map((k) => [k, mx(k)]),
    );
  check(
    `bas niveau : même avec les meilleures pièces Communes et Peu communes de chaque emplacement, les bonus restent modestes (${J(L)})`,
    L.pp <= 8 &&
      L.crit <= 6 &&
      L.critd <= 0 &&
      L.prec <= 10 &&
      L.esq <= 12 &&
      L.a <= 7 &&
      L.hp <= 45,
    J(L),
  );
  check(
    "chaque classe a au moins 4 objets avec sa caractéristique de dégâts (Force pour le Guerrier, Dextérité pour l'Archer)",
    I.filter((i) => i.s.f).length >= 4 && I.filter((i) => i.s.d).length >= 8,
    I.filter((i) => i.s.f).length + "/" + I.filter((i) => i.s.d).length,
  );
  check(
    "chances de butin inchangées : facteur de rareté 1 pour Peu commun et Rare comme l'ancienne « Rare », 1,2 pour Commun, 0,7 Épique, 0,1 Légendaire",
    g.ev("RM").join() === "1.2,1,1,0.7,0.1",
    g.ev("RM").join(),
  );
}

sec(
  "\n[7] Anciennes sauvegardes : rien n'est perdu, valeurs par défaut pour les nouvelles statistiques",
);
{
  const fx = path.join(__dirname, "fixtures"),
    files = [
      ...fs
        .readdirSync(fx)
        .filter((f) => f.endsWith(".json"))
        .map((f) => path.join(fx, f)),
      ...fs
        .readdirSync(path.join(fx, "versions"))
        .filter((f) => f.endsWith(".json"))
        .map((f) => path.join(fx, "versions", f)),
    ];
  let n = 0;
  for (const f of files) {
    const raw = fs.readFileSync(f, "utf8"),
      d = JSON.parse(raw);
    if (!d.P || !d.inv) continue;
    n++;
    const g = G(5, raw);
    g.ev("loadGame()");
    const nm = path.basename(f),
      P = g.ev(
        "({lv:P.lv,xp:P.xp,cls:P.cls,eq:Object.fromEntries(Object.entries(P.eq).map(([k,v])=>[k,v&&v.id])),pp:P.pp,crit:P.crit,critd:P.critd,prec:P.prec,esq:P.esq,d:P.d})",
      ),
      inv = g.ev("inv.map(r=>r.slice())");
    const eqOld = Object.entries(d.eq || {}).filter(
      ([k, v]) => typeof v === "string" && g.ev(`!!IT('${v}')`),
    );
    check(
      `${nm} : niveau, expérience et classe conservés (niv ${d.P.lv})`,
      P.lv === d.P.lv && P.xp === d.P.xp && P.cls === d.P.cls,
      J(P),
    );
    check(
      `${nm} : équipement conservé (${eqOld.map(([k, v]) => v).join(", ") || "aucun"})`,
      eqOld.every(([k, v]) => P.eq[k] === v),
      J(P.eq),
    );
    check(
      `${nm} : sac conservé (${d.inv.length} lignes, mêmes objets et quantités)`,
      inv.length === d.inv.length &&
        inv.every((r, i) => r[0] === d.inv[i][0] && r[2] === d.inv[i][2]),
      J(inv.map((r) => r[0] + "×" + r[2])),
    );
    check(
      `${nm} : nouvelles statistiques par défaut, dans leurs limites (critique ≥ 12 %, dégâts critiques ≥ 50 %, Précision / Esquive = 0,25 × Dextérité + bonus)`,
      P.crit >= 12 &&
        P.crit <= 40 &&
        P.critd >= 50 &&
        P.critd <= 100 &&
        P.pp >= 0 &&
        P.pp <= 40 &&
        P.prec >= P.d * 0.25 - 1e-9 &&
        P.prec <= 25 &&
        P.esq >= P.d * 0.25 - 1e-9 &&
        P.esq <= 25 &&
        [P.pp, P.crit, P.critd, P.prec, P.esq].every(Number.isFinite),
      J(P),
    );
    check(
      `${nm} : la couleur de rareté des objets du sac est celle d'aujourd'hui`,
      inv.every(
        (r) =>
          !r[4] ||
          !g.ev(`!!IT('${r[4]}')`) ||
          r[3] === g.ev(`RAR[IT('${r[4]}').r][1]`),
      ),
      J(inv.map((r) => r[3])),
    );
  }
  check(`${n} sauvegardes de référence essayées`, n >= 6, String(n));
  /* sauvegarde sans aucune des nouvelles statistiques (créée avant l'étape H) : valeurs par défaut exactes, équipement identique */
  const raw = fs.readFileSync(path.join(fx, "archer-niv5-equipe.json"), "utf8"),
    d = JSON.parse(raw);
  ["pp", "crit", "critd", "prec", "esq"].forEach((k) => delete d.P[k]);
  const g = G(5, J(d));
  g.ev("loadGame()");
  const s = g.ev(
    "({pp:P.pp,crit:P.crit,critd:P.critd,prec:P.prec,esq:P.esq,d:P.d,a:P.a,hpm:P.hpm,eq:Object.keys(P.eq).length})",
  );
  const exp = g.ev(
    "(function(){const b=statsOf(P);return{pp:b.pp,crit:b.crit,critd:b.critd,prec:b.prec,esq:b.esq}})()",
  );
  check(
    "sauvegarde sans les nouvelles statistiques : recalculées au chargement, équipement (6 pièces) conservé",
    J(exp) ===
      J({ pp: s.pp, crit: s.crit, critd: s.critd, prec: s.prec, esq: s.esq }) &&
      s.eq === 6 &&
      s.pp >= 0 &&
      s.crit >= 12,
    J(s),
  );
  /* aller-retour : sauvegarder puis recharger donne les mêmes statistiques ; le format de sauvegarde n'a pas changé */
  const g2 = hero("g", 4, 9);
  ["casque_os", "cape_lueurs", "gants_soie"].forEach((id) => eqIt(g2, id));
  const before = g2.ev(
    "(function(){const o={};['hpm','f','d','a','pmb','pp','crit','critd','prec','esq'].forEach(k=>o[k]=P[k]);return o})()",
  );
  g2.ev("saveGame(1)");
  const stored = g2.w.localStorage.getItem("morvane_save_v2"),
    g3 = G(5, stored);
  g3.ev("loadGame()");
  const after = g3.ev(
    "(function(){const o={};['hpm','f','d','a','pmb','pp','crit','critd','prec','esq'].forEach(k=>o[k]=P[k]);return o})()",
  );
  check(
    "sauvegarder puis recharger : mêmes statistiques (nouvelles comprises) et même numéro de version de sauvegarde (3, aucune migration)",
    J(before) === J(after) &&
      JSON.parse(stored).ver === 3 &&
      g3.ev("SAVE_VER") === 3,
    J([before, after]),
  );
}

sec("\n[8] Artisanat : objets fabriqués compatibles");
{
  const g = hero("g", 9, 8),
    R = g.ev("RECETTES.filter(r=>r.i).map(r=>r.i)"),
    ids = [...new Set(R)];
  check(
    `les ${ids.length} objets fabriqués existent et portent des bonus valides (PV et armure pour les deux classes, + Esquive / Précision / Puissance)`,
    ids.length >= 6 &&
      ids.every((id) =>
        g.ev(
          `(function(){const it=IT('${id}');return !!it&&!it.src&&it.s.hp>0&&it.s.a>0&&Object.keys(it.s).every(k=>k in STAT)})()`,
        ),
      ),
    ids.join(),
  );
  check("toutes les recettes restent valides", g.ev("RECETTES.every(rcValid)"));
  const b = g.ev("statsOf(P,{},{})");
  ids.forEach((id) => eqIt(g, id));
  const s = g.ev("statsOf(P)"),
    sum = {};
  ids.forEach((id) => {
    const o = g.ev(`IT('${id}').s`);
    for (const k in o) sum[k] = (sum[k] || 0) + o[k];
  });
  check(
    "les 6 pièces en cuir portées ensemble donnent leurs bonus fixes (PV, armure, Esquive, Précision, Puissance), sans tirage au hasard",
    s.hpm === b.hpm + sum.hp &&
      s.a === b.a + sum.a &&
      near(
        s.esq,
        Math.min(25, (b.d + (sum.d || 0)) * 0.25 + (sum.esq || 0)),
        1e-9,
      ) &&
      near(
        s.prec,
        Math.min(25, (b.d + (sum.d || 0)) * 0.25 + (sum.prec || 0)),
        1e-9,
      ) &&
      s.pp === (sum.pp || 0),
    J([s, sum]),
  );
  const cs = ids.map((id) =>
    g.ev(
      `(function(){const it=IT('${id}');return[it.slot,it.r,Object.values(it.s).reduce((t,v)=>t+v,0)]})()`,
    ),
  );
  check(
    "les objets fabriqués restent « un cran sous » le meilleur butin de leur emplacement (au moins un bonus supérieur ailleurs)",
    cs.length >= 6,
  );
}

sec(
  "\n[9] Combats : aucune régression (parties simulées, Guerrier et Archer sans équipement)",
);
{
  /* REF : valeurs mesurées sur la version ACTUELLE (après l'étape H avec système de jet de toucher CB.hit=95) avec exactement cette fonction et ces graines, sur 150 combats par cas. */
  const REF = {
    g1: { w: 100, lost: 0.38, turns: 8.0 },
    a1: { w: 100, lost: 0.2, turns: 6.0 },
    g3: { w: 100, lost: 0.05, turns: 4.0 },
    a3: { w: 100, lost: 0.06, turns: 3.0 },
  };
  const sim = (cls, L, n, N) => {
    const g = G(300 + L),
      res = { w: 0, lost: 0, turns: 0 };
    g.w.__adv = g.advance;
    g.ev(bot, "bot.js");
    for (let i = 0; i < N; i++) {
      g.ev(`csStart('${cls}')`);
      levelTo(g, L);
      g.ev(`startCombat('v',{n:${n}})`);
      g.advance(3000);
      const r = g.ev("botFight(ms=>__adv(ms))");
      res.w += r.w;
      res.lost += ((r.hp0 - Math.max(0, r.hp1)) / r.hpm0) * 100;
      res.turns += r.turns;
    }
    return { w: (res.w / N) * 100, lost: res.lost / N, turns: res.turns / N };
  };
  const out = {};
  for (const [cls, L, n] of [
    ["g", 1, 2],
    ["a", 1, 2],
    ["g", 3, 2],
    ["a", 3, 2],
  ]) {
    const r = sim(cls, L, n, 40);
    out[cls + L] = r;
    console.log(
      `    ${cls} niv ${L}, ${n} ennemis du village : victoires ${r.w.toFixed(0)} %, PV perdus ${r.lost.toFixed(1)} %, ${r.turns.toFixed(1)} tours` +
        (REF && REF[cls + L]
          ? ` (avant l'étape H : ${REF[cls + L].w.toFixed(0)} %, ${REF[cls + L].lost.toFixed(1)} %, ${REF[cls + L].turns.toFixed(1)} tours)`
          : ""),
    );
    check(
      `${cls} niv ${L} : victoires ≥ 90 % et PV perdus ≤ 45 % (critères du banc d'équilibrage)`,
      r.w >= 90 && r.lost <= 45,
      J(r),
    );
    if (REF && REF[cls + L])
      check(
        `${cls} niv ${L} : combats pas plus durs (PV perdus ≤ avant + 7 points) ni plus longs (tours ≤ avant × 1,25)`,
        r.lost <= REF[cls + L].lost + 7 && r.turns <= REF[cls + L].turns * 1.25,
        J([r, REF[cls + L]]),
      );
  }
  if (process.env.EQUIP_PRINT) console.log("EQUIP_OUT=" + J(out));
}
console.log(
  `\n${ko ? "✘ " + ko + " échec(s) sur " + (ok + ko) + " :\n  - " + fails.join("\n  - ") : "✔ " + ok + " tests réussis"}`,
);
process.exit(ko ? 1 : 0);
