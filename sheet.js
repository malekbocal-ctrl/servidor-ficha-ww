/* Lógica da ficha (Wanted Warriors). Depende de window.CLOUD, definido em ficha.html. */
var KEY = "wanted-warriors-sheet-v3";
var SECS = ["tecnicas", "despertar", "ativas", "passivas"];
var DEF = {
  ident: {nome:"", funcao:"", doutrina:"", classe:"", akuma:"", fsDano:"", fsEst:""},
  tecnicas: [], despertar: [], ativas: [], passivas: []
};
var NEW = {
  tecnicas: ["Nova técnica","0 EST","Descreva o efeito da técnica."],
  despertar: ["Novo despertar","10 EST","Descreva o despertar. Bônus de atributo no formato +5 VIG."],
  ativas: ["Nova habilidade","1x por combate","Descreva a habilidade."],
  passivas: ["Nova habilidade passiva","","Descreva a habilidade."]
};
var KEYS = {"Força":"fo","Destreza":"des","Agilidade":"agi","Energia":"eng","Vigor":"vig","Inteligência":"int"};
var ABBR = {FOR:"fo",DEX:"des",AGI:"agi",ENG:"eng",VIG:"vig",INT:"int"};

/* ---- Sistema de pontos ---- */
/* POINTS: limite de pontos da ficha. Padrão 120; uma ficha pode ter outro limite salvo em data.ptsMax */
var POINTS_PADRAO = 120, POINTS = POINTS_PADRAO, CLASS_COST = 20, MAX_CLASSES = 2, FUNC_COST = 5;
/* Deslocamento em metros; no tabuleiro cada casa vale 1,5 m (9 m = 6 casas) */
function deslM(agi){ return window.WW_REGRAS ? window.WW_REGRAS.desl(agi, S) : 5 + agi; }   // 5 + AGI (+4 m com Black Leg)
function deslTxt(m){ m = Math.max(0, m); var c = Math.floor(m / 1.5 + 1e-9); return m + " m (" + c + (c === 1 ? " casa" : " casas") + ")"; }
/* Cada função de bordo custa FUNC_COST pts. Várias funções são separadas por vírgula, / ou ; */
function funcCount(){
  var t = (S.ident && S.ident.funcao) || "";
  return t.split(/[,;\/]+/).filter(function(x){ return x.trim() !== ""; }).length;
}
var CLASSES = [
  {n:"Imprudente", tag:"Movimento duplo e imprevisibilidade", free:{"Duro de Matar":1}, items:[
    ["passivas","Freestyle vantajoso","","Vantagem em testes de Freestyle."],
    ["passivas","Movimento duplo","","Em combate, pode fazer duas ações de movimento."],
    ["passivas","Imprevisibilidade","","Não pode ser contra-atacado nem defendido, apenas esquivado."]
  ]},
  {n:"Especialista", tag:"Haki, profissão e técnicas mais baratas", free:{}, items:[
    ["passivas","Haki mais rápido","","Reduz o tempo de recarga de um dos tipos de Haki, à escolha do personagem."],
    ["passivas","Profissão vantajosa","","Vantagem em testes de Profissão."],
    ["passivas","Mestre de técnicas","","Despertar custa metade do preço (4 pts) e Criação também (3 pts). O contador de pontos aplica o desconto."]
  ]},
  {n:"Combatente", tag:"Artes marciais e giro de dano", free:{"Bloqueio Agressivo":1, "Duro de Matar":1}, items:[
    ["passivas","Artes marciais vantajosas","","Vantagem em testes que utilizam arte marcial."],
    ["passivas","Determinação +1","","+1 ponto de determinação: ganha mais uma aptidão Duro de Matar grátis."],
    ["passivas","Bloquear agressivo","","Ganha a aptidão Bloqueio Agressivo grátis. O contador de pontos já aplica."],
    ["ativas","Giro de dano","1x por combate","Gira o dano duas vezes em um inimigo específico.","livre"]
  ]},
  {n:"Infantaria", tag:"Doutrinas armadas e Criação grátis", free:{"Criação":2}, items:[
    ["passivas","Doutrina armada vantajosa","","Vantagem em testes utilizando qualquer doutrina armada."],
    ["passivas","Doutrina Polivalente","","Escolha 1 doutrina grátis entre Espadachim, Boxe, Atirador ou Black Leg (seletor no quadro da classe Infantaria)."],
    ["ativas","Golpe de doutrina","3x por combate","Sangramento, queimação e atordoamento sempre garantidos em qualquer ataque utilizando sua doutrina.","livre"]
  ]},
  {n:"Maestro", tag:"Apoio à tripulação e controle de turnos", free:{}, items:[
    ["ativas","Incentivar","3x por combate","Dá vantagem nos testes de companheiros de tripulação.","padrao"],
    ["ativas","Ação de movimento cedida","","Pode abrir mão da sua ação de movimento para que um companheiro tenha uma ação de movimento extra no próximo turno.","mov"],
    ["passivas","Iniciativa dominante","","Sempre que tirar o maior resultado de iniciativa em um combate, começa podendo atacar duas vezes ou se movimentar duas vezes."],
    ["ativas","Maestro dos turnos","1x por sessão","Define a ordem dos turnos em um combate: decide quem vai primeiro, segundo, por último e assim por diante. Ação livre, só na 1ª rodada do combate.","livre"]
  ]}
];
var APTS = [
  {n:"Acuidade", cost:4, d:"Usa combate corporal e combate a distância com o mesmo atributo (Força ou Destreza)."},
  {n:"Versátil", cost:4, d:"Usa Técnica e Freestyle com o mesmo atributo (Força ou Destreza)."},
  {n:"Bloqueio Agressivo", cost:4, d:"Ao usar uma ação de bloqueio, o personagem pode imediatamente contra-atacar caso a diferença do dado seja de mais de 5 no resultado."},
  {n:"Espadachim", cost:4, max:3, d:"Pode usar Itoryu com espadas sem desvantagem e realizar ataques com elas sem penalidade. Na segunda compra pode usar Nitoryu; na terceira, Santoryu. Máximo de 3 compras."},
  {n:"Boxe", cost:4, d:"Vira um usuário exímio de luta com as mãos: +3 em combate corpo a corpo e +1 em esquiva por compra."},
  {n:"Atirador", cost:4, max:4, d:"Pode usar armas de fogo sem desvantagem e realizar disparos sem penalidade, com +2 em testes de combate a distância. Máximo de 4 compras."},
  {n:"Black Leg", cost:4, max:3, d:"Vira um usuário exímio de luta com os pés: +2 em combate corpo a corpo quando usados apenas os pés, além de +4 em deslocamento. Máximo de 3 compras."},
  {n:"Ágil", cost:6, d:"Vantagem em esquiva."},
  {n:"Parrudo", cost:4, d:"Perde 5 m de deslocamento para ganhar +50 de HP."},
  {n:"Criação", cost:6, d:"Pode ser comprada quantas vezes quiser. Permite criar as técnicas (de akuma e de doutrinas)."},
  {n:"Despertar", cost:8, d:"Pode ser comprada quantas vezes quiser. Permite criar as transformações (de akuma e de doutrina)."},
  {n:"Duro de Matar", cost:4, d:"Ao tomar um dano massivo, o personagem pode gastar esta aptidão uma vez por sessão para sobreviver com 1 de vida."}
];
var POLY = ["Espadachim", "Boxe", "Atirador", "Black Leg"];
var ptsReg = {cls:[], apt:[]}, toastT = null, clsPick = false;
function $id(i){ return document.getElementById(i); }
function classObj(n){ return CLASSES.filter(function(c){ return c.n === n; })[0] || null; }
function freeApt(n, list){
  var t = 0;
  var l = list || S.classes;
  l.forEach(function(c){ var o = classObj(c); if(o && o.free[n]){ t += o.free[n]; } });
  if(S.poly === n && l.indexOf("Infantaria") > -1){ t += 1; }
  return t;
}
function aptUnit(a, list){
  var l = list || S.classes;
  if((a.n === "Despertar" || a.n === "Criação") && l.indexOf("Especialista") > -1){ return a.cost / 2; }
  return a.cost;
}
function spentParts(list){
  var at = 0, ap = 0;
  Object.keys(BASE).forEach(function(k){ at += BASE[k]; });
  APTS.forEach(function(a){ ap += (S.apt[a.n] || 0) * aptUnit(a, list); });
  var cl = list.length * CLASS_COST;
  var fn = funcCount() * FUNC_COST;
  return {at:at, cl:cl, ap:ap, fn:fn, total:at + cl + ap + fn};
}
function toast(m){
  var t = $id("toast"); if(!t){ return; }
  t.textContent = m; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(function(){ t.hidden = true; }, 5000);
}
function canSpend(cost){
  if(CLOUD.npc){ return true; }   // NPC: sem limite de pontos
  var left = POINTS - spentParts(S.classes).total;
  if(left <= 0){ toast("Limite de " + POINTS + " pontos atingido. Compras bloqueadas: libere pontos antes de comprar mais."); return false; }
  if(cost > left){ toast("Pontos insuficientes: custa " + cost + " e restam " + left + "."); return false; }
  return true;
}
function syncClasse(){
  S.ident.classe = S.classes.join(" / ");
  var e = document.querySelector('.ed-id[data-k="classe"]');
  if(e){ e.textContent = S.ident.classe; }
}
/* Item de habilidade de classe: [seção, nome, custo, descrição, tipo de ação (opcional)] */
function classItem(a, id, cls){ var o = {id:id, n:a[1], c:a[2], d:a[3], cls:cls}; if(a[4]){ o.act = a[4]; } return o; }
/* Fichas antigas: cada habilidade de classe vai para a seção (ativa ou passiva) que a classe define hoje.
   Mantém o id, os usos e o tipo de ação já escolhido. Devolve true se mudou algo. */
function reclassify(){
  var mudou = false;
  SECS.forEach(function(k){
    S[k] = S[k].filter(function(x){
      var c = x && x.cls ? classObj(x.cls) : null;
      var def = c ? c.items.filter(function(a){ return a[1] === x.n; })[0] : null;
      if(!def || def[0] === k || SECS.indexOf(def[0]) < 0){ return true; }
      if(def[4] && !x.act){ x.act = def[4]; }
      S[def[0]].push(x); mudou = true;
      return false;
    });
  });
  return mudou;
}
function addClassItems(c){
  c.items.forEach(function(a){ S[a[0]].push(classItem(a, nid++, c.n)); });
}
function removeClassItems(name){
  SECS.forEach(function(k){
    S[k] = S[k].filter(function(x){ if(x.cls === name){ delete uses[x.id]; return false; } return true; });
  });
}
/* Janela de confirmação antes de apagar algo da ficha */
var DEL_NOME = {tecnicas:"a técnica", despertar:"o despertar", ativas:"a habilidade ativa", passivas:"a habilidade passiva", ataques:"o ataque"};
function confirmaExcluir(sec, it){
  var n = String((it && it.n) || "").trim() || "sem nome";
  return window.confirm("Excluir " + (DEL_NOME[sec] || "o item") + " \"" + n + "\"?\n\nIsso apaga o nome, a descrição e os usos dele. Não dá para desfazer.");
}
function toggleClass(c){
  var i = S.classes.indexOf(c.n);
  if(i > -1){
    var next = S.classes.filter(function(x){ return x !== c.n; });
    var after = spentParts(next).total;
    if(after > POINTS && after > spentParts(S.classes).total){
      toast("Não é possível remover " + c.n + ": sem os descontos dela suas compras passariam de " + POINTS + " pontos. Remova alguma compra antes.");
      return;
    }
    if(!window.confirm("Remover a classe " + c.n + "?\n\nAs habilidades dessa classe saem da ficha e as aptidões grátis dela deixam de valer.")){ return; }
    S.classes = next; removeClassItems(c.n); clsPick = false; if(c.n === "Infantaria"){ S.poly = ""; }
  } else {
    if(S.classes.length >= MAX_CLASSES){ toast("Cada personagem pode ter no máximo " + MAX_CLASSES + " classes."); return; }
    if(!canSpend(CLASS_COST)){ return; }
    S.classes.push(c.n); addClassItems(c); clsPick = false;
  }
  if(window.WW_REGRAS){ window.WW_REGRAS.imprudente(S); }   // pegou ou tirou Imprudente: ajusta as ações de movimento
  syncClasse(); renderAll(); show();
}
function buyApt(a){
  var owned = (S.apt[a.n] || 0) + freeApt(a.n);
  if(a.max && owned >= a.max){ toast("Limite de " + a.max + " compras de " + a.n + " atingido."); return; }
  if(!canSpend(aptUnit(a))){ return; }
  S.apt[a.n] = (S.apt[a.n] || 0) + 1; show();
}
function sellApt(a){
  if((S.apt[a.n] || 0) > 0){ S.apt[a.n]--; show(); }
}
function mkExpand(d){
  var ex = el("button", "ico exp"); ex.type = "button"; ex.textContent = "▾"; ex.setAttribute("aria-label", "Mostrar descrição");
  ex.addEventListener("click", function(){ d.classList.toggle("open"); });
  return ex;
}
function mkDesc(text){
  var w = el("div", "desc"), i = el("div"), p = el("p", "pl"); p.textContent = text;
  i.appendChild(p); w.appendChild(i); return w;
}
function classText(c){
  var L = c.items.map(function(a){ return "• " + a[1] + ": " + a[3]; });
  Object.keys(c.free).forEach(function(k){ L.push("• Aptidão grátis: " + k + (c.free[k] > 1 ? " (×" + c.free[k] + ")" : "") + "."); });
  return L.join("\n");
}
function buildPoints(){
  buildActs();
  $id("dm-use").addEventListener("click", useDM);
  $id("dm-reset").addEventListener("click", function(){
    if(!(S.dmUsed > 0)){ toast("Os usos de Duro de Matar já estão completos."); return; }
    if(!confirm("Novo arco: restaurar os usos de Duro de Matar?")){ return; }
    S.dmUsed = 0; show();
  });
  var cr = $id("classes"), ar = $id("aptidoes");
  if(!cr || !ar){ return; }
  var chosen = el("div", "cls-chosen"), pick = el("div", "cls-grid"), add = el("button", "mini cls-add");
  pick.setAttribute("role", "group"); pick.setAttribute("aria-label", "Escolha uma classe");
  add.type = "button";
  add.addEventListener("click", function(){ clsPick = !clsPick; updPoints(); });
  CLASSES.forEach(function(c){
    var tile = el("button", "cls-tile"); tile.type = "button"; tile.title = classText(c);
    var tn = el("span", "cn"); tn.textContent = c.n;
    var tp = el("span", "cp"); tp.textContent = CLASS_COST + " pts";
    var tt = el("span", "ct"); tt.textContent = c.tag;
    tile.appendChild(tn); tile.appendChild(tp); tile.appendChild(tt);
    tile.addEventListener("click", function(){ toggleClass(c); });
    pick.appendChild(tile);
    var d = el("div", "item sel cls-card"), h = el("div", "head");
    var nm = el("span", "nm"); nm.textContent = c.n;
    var cs = el("span", "cost"); cs.textContent = CLASS_COST + " pts";
    var rm = el("button", "ico"); rm.type = "button"; rm.textContent = "✕"; rm.setAttribute("aria-label", "Remover a classe " + c.n);
    rm.addEventListener("click", function(){ toggleClass(c); });
    h.appendChild(nm); h.appendChild(cs); h.appendChild(mkExpand(d)); h.appendChild(rm);
    d.appendChild(h);
    if(c.n === "Infantaria"){
      var ex = el("div", "cls-extra"), lb = el("label"), sl = el("select");
      sl.id = "poly-sel"; lb.setAttribute("for", "poly-sel"); lb.textContent = "Doutrina Polivalente (grátis):";
      [""].concat(POLY).forEach(function(p){ var o = el("option"); o.value = p; o.textContent = p || "Escolher…"; sl.appendChild(o); });
      sl.addEventListener("change", function(){
        var v = sl.value, a = APTS.filter(function(x){ return x.n === v; })[0];
        if(a && a.max && (S.apt[a.n] || 0) + freeApt(a.n) + 1 > a.max){
          toast("Você já está no limite de " + a.max + " compras de " + a.n + ". Escolha outra doutrina ou remova uma compra.");
          sl.value = S.poly || ""; return;
        }
        S.poly = v; show();
      });
      ex.appendChild(lb); ex.appendChild(sl); d.appendChild(ex); ptsReg.poly = sl;
    }
    d.appendChild(mkDesc(classText(c))); d.hidden = true;
    chosen.appendChild(d);
    ptsReg.cls.push({c:c, tile:tile, card:d});
  });
  cr.appendChild(chosen); cr.appendChild(add); cr.appendChild(pick);
  ptsReg.clsPick = pick; ptsReg.clsAdd = add;
  APTS.forEach(function(a){
    var d = el("div", "item apt"), h = el("div", "head");
    var nm = el("span", "nm"); nm.textContent = a.n;
    var fr = el("span", "apt-fr"), cs = el("span", "cost");
    var mn = el("button", "mini stp"); mn.type = "button"; mn.textContent = "−"; mn.setAttribute("aria-label", "Remover uma compra de " + a.n);
    var ct = el("span", "apt-ct"); ct.setAttribute("aria-live", "polite");
    var pl = el("button", "mini stp"); pl.type = "button"; pl.textContent = "+"; pl.setAttribute("aria-label", "Comprar " + a.n);
    mn.addEventListener("click", function(){ sellApt(a); });
    pl.addEventListener("click", function(){ buyApt(a); });
    h.appendChild(nm); h.appendChild(fr); h.appendChild(cs); h.appendChild(mn); h.appendChild(ct); h.appendChild(pl); h.appendChild(mkExpand(d));
    d.appendChild(h); d.appendChild(mkDesc(a.d));
    ar.appendChild(d); ptsReg.apt.push({a:a, d:d, fr:fr, cs:cs, mn:mn, ct:ct, pl:pl});
  });
}
var ACT_KEYS = ["padrao", "mov", "livre"], ACT_NAMES = {padrao:"Ação padrão", mov:"Ação de movimento", livre:"Ação livre"};
var actReg = {};
function mkActRow(it){
  var r = el("div", "act-row"), l = el("label"), s = el("select");
  s.id = "act-" + it.id; l.setAttribute("for", s.id); l.textContent = "Tipo de ação:";
  ACT_KEYS.forEach(function(k){ var o = el("option"); o.value = k; o.textContent = ACT_NAMES[k]; s.appendChild(o); });
  s.value = ACT_KEYS.indexOf(it.act) > -1 ? it.act : "padrao";
  s.addEventListener("change", function(){ it.act = s.value; save(); });
  r.appendChild(l); r.appendChild(s); return r;
}
/* Efeito especial no combate: vem da lista fixa em common.js (WW_TEC_FX), presa ao nome do personagem
   e ao nome da técnica. Aqui só mostra, sem nada para escolher. */
var fxRows = [];
function mkFxRow(it){
  var r = el("div", "act-row fx-row");
  r.title = "Efeito especial desta técnica nesta ficha: aplicado quando ela é usada pelo tabuleiro do combate, mirando no alvo.";
  fxRows.push({it: it, r: r}); updFxRow(it, r);
  return r;
}
function updFxRow(it, r){
  var fx = window.WW_TEC_FX ? window.WW_TEC_FX.de(charName(), it.n) : null;
  r.hidden = !fx; r.textContent = fx ? "Efeito no combate: " + window.WW_TEC_FX.texto(fx) : "";
}
function updFxRows(){
  fxRows = fxRows.filter(function(x){ return x.r.isConnected; });
  fxRows.forEach(function(x){ updFxRow(x.it, x.r); });
}
function actMax(k){ return S.act[k + "Max"]; }
function actUsed(k){ return Math.min(S.act[k + "Used"] || 0, actMax(k)); }
var ACT_TXT = {pad:"padrão", mov:"de movimento"}, actHist = [], dmHome = null, dmNext = null;
function spendAct(k){
  if(actMax(k) - actUsed(k) <= 0){ toast("Sem ações " + ACT_TXT[k] + " restantes neste turno."); return; }
  S.act[k + "Used"] = actUsed(k) + 1; actHist.push(k); show();
}
function newTurn(){
  var b = Math.max(0, Math.min(9, parseInt(S.act.padBonus, 10) || 0));   // ação extra ganha antes (ex.: Blitzkrieg)
  var mb = Math.max(0, Math.min(9, parseInt(S.act.movBonus, 10) || 0));  // Ação de movimento cedida
  S.act.padUsed = -b; S.act.movUsed = -mb; delete S.act.padBonus; delete S.act.movBonus; actHist = []; show();
}
/* Chegou a vez desta ficha no combate (aviso do common.js): zera as ações uma vez por turno */
window.addEventListener("ww-turno", function(ev){
  var d = ev.detail || {};
  if(String(d.ficha) !== String(CLOUD.id) || !window.WW_TURNO){ return; }
  var row = window.WW_COMBATE, parts = row && row.estado && Array.isArray(row.estado.parts) ? row.estado.parts : [];
  if(window.WW_TURNO.zerar(S.act, d.chave, S, parts)){ actHist = []; show(); }
});
function moveDM(){
  var b = $id("dm"), slot = $id("ses-dm-slot"); if(!b || !slot){ return; }
  if(!dmHome){ dmHome = b.parentNode; dmNext = b.nextSibling; }
  if(isPlay()){ slot.appendChild(b); } else { dmHome.insertBefore(b, dmNext); }
}
function quickAdj(which, sign){
  var s = which === "hp" ? hp : est, inp = $id("ses-" + which + "v"), v = parseInt(inp.value, 10);
  if(isNaN(v) || v <= 0){ inp.focus(); return; }
  s.value = Math.max(0, Math.min(+s.max, +s.value + sign * v)); inp.value = ""; show();
}
function buildActs(){
  var cfg = $id("act-cfg");
  [["pad", "Ações padrão"], ["mov", "Ações de movimento"]].forEach(function(x){
    var k = x[0], hx = $id("hx-" + k); if(!hx || !cfg){ return; }
    hx.addEventListener("click", function(){ spendAct(k); });
    var row = el("span", "acfg-row"), lb = el("span"), mn = el("button", "mini stp"), v = el("b"), pl = el("button", "mini stp");
    lb.textContent = x[1] + " por turno:";
    mn.type = "button"; mn.textContent = "−"; mn.setAttribute("aria-label", "Diminuir " + x[1].toLowerCase() + " por turno");
    pl.type = "button"; pl.textContent = "+"; pl.setAttribute("aria-label", "Aumentar " + x[1].toLowerCase() + " por turno");
    row.appendChild(lb); row.appendChild(mn); row.appendChild(v); row.appendChild(pl);
    cfg.appendChild(row);
    /* Os mesmos controles também ficam embaixo do hexágono, no modo sessão */
    var adj = el("span", "hxadj"), smn = el("button", "mini"), spl = el("button", "mini");
    smn.type = "button"; smn.textContent = "−"; smn.title = "Diminuir " + x[1].toLowerCase() + " por turno"; smn.setAttribute("aria-label", smn.title);
    spl.type = "button"; spl.textContent = "+"; spl.title = "Aumentar " + x[1].toLowerCase() + " por turno"; spl.setAttribute("aria-label", spl.title);
    adj.appendChild(smn); adj.appendChild(spl); $id("hxc-" + k).appendChild(adj);
    function dec(){ S.act[k + "Max"] = Math.max(0, actMax(k) - 1); S.act[k + "Used"] = actUsed(k); show(); }
    function inc(){ S.act[k + "Max"] = Math.min(9, actMax(k) + 1); show(); }
    mn.addEventListener("click", dec); smn.addEventListener("click", dec);
    pl.addEventListener("click", inc); spl.addEventListener("click", inc);
    actReg[k] = {hx:hx, n:hx.querySelector("small"), v:v, mn:mn, pl:pl, smn:smn, spl:spl};
  });
  $id("new-turn").addEventListener("click", newTurn);
  $id("undo-act").addEventListener("click", function(){
    var k = actHist.pop();
    if(k){ S.act[k + "Used"] = Math.max(-9, actUsed(k) - 1); }
    show();
  });
  $id("play-reset-uses").addEventListener("click", function(){ resetUses(["ativas"]); show(); });
  document.querySelectorAll("#session [data-q]").forEach(function(b){
    b.addEventListener("click", function(){ quickAdj(b.getAttribute("data-q"), +b.getAttribute("data-s")); });
  });
  [["ses-hpv", "hp", -1], ["ses-estv", "est", -1]].forEach(function(x){
    $id(x[0]).addEventListener("keydown", function(ev){ if(ev.key === "Enter"){ ev.preventDefault(); quickAdj(x[1], x[2]); } });
  });
  document.addEventListener("keydown", function(ev){
    if(!isPlay() || ev.ctrlKey || ev.metaKey || ev.altKey){ return; }
    var t = ev.target;
    if(t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))){ return; }
    var key = (ev.key || "").toLowerCase();
    if(key === "n"){ newTurn(); }
    else if(key === "1"){ spendAct("pad"); }
    else if(key === "2"){ spendAct("mov"); }
    else if(key === "d"){ $id("ses-hpv").focus(); }
    else { return; }
    ev.preventDefault();
  });
  document.addEventListener("ww-mode", function(){ moveDM(); renderAll(); refreshUI(); rollAtkLabels(); });
}
function updActs(){
  ["pad", "mov"].forEach(function(k){
    var r = actReg[k]; if(!r){ return; }
    var max = actMax(k), rem = Math.max(0, max - actUsed(k));
    r.n.textContent = rem + "/" + max; r.v.textContent = max;
    r.hx.classList.toggle("out", rem <= 0);
    var bn = Math.max(0, parseInt(S.act[k + "Bonus"], 10) || 0);   // ação extra que entra no próximo turno
    r.hx.setAttribute("aria-label", "Ações " + ACT_TXT[k] + ": " + rem + " de " + max + " restantes" + (bn ? ", mais " + bn + " no próximo turno" : "") + ". Clique para gastar uma.");
    r.hx.title = bn ? "+" + bn + " ação " + ACT_TXT[k] + " extra no próximo turno" : "";
    r.hx.classList.toggle("bonus", bn > 0);
    r.mn.disabled = r.smn.disabled = max <= 0; r.pl.disabled = r.spl.disabled = max >= 9;
  });
  var u = $id("undo-act"); if(u){ u.disabled = !actHist.length; }
}
function updSession(){
  if(!$id("session") || !isPlay()){ return; }
  var A = effAttrs();
  $id("ses-name").textContent = charName();
  $id("ses-awake").hidden = !awakened;
  [[hp, "hp"], [est, "est"]].forEach(function(g){
    var s = g[0], m = +s.max;
    $id("ses-" + g[1]).textContent = s.value;
    $id("ses-" + g[1] + "m").textContent = s.max;
    $id("ses-" + g[1] + "b").style.width = (m > 0 ? 100 * s.value / m : 0) + "%";
  });
  var kv = $id("ses-kv"); kv.textContent = "";
  [["Deslocamento", deslTxt(deslM(A.agi))],["Esquiva", 5 + A.agi + BONUS.esqv + aptB("esqv")], ["CC", fmtMod(atkMod("CC"))],
   ["CD", fmtMod(atkMod("CD"))], ["Freestyle", fmtMod(atkMod("FS"))], ["Técnica", fmtMod(atkMod("TC"))]].forEach(function(x){
    var d = el("div"), s = el("span"), b = el("b");
    s.textContent = x[0]; b.textContent = x[1];
    d.appendChild(s); d.appendChild(b); kv.appendChild(d);
  });
}
function placeSession(){
  var spent = $id("grp-spent"); if(!spent){ return; }
  var list = reg.filter(function(r){ return r.sec !== "passivas"; }), moved = false;
  list.forEach(function(r){
    r.dest = (!r.u.hidden && r.u.disabled) ? spent : rootFor(r.sec, r.it);
    if(r.d.parentNode !== r.dest){ moved = true; }
  });
  if(moved){ list.forEach(function(r){ r.dest.appendChild(r.d); }); }
  var n = spent.children.length;
  $id("spent-n").textContent = n; $id("spent-box").hidden = n === 0;
  $id("pas-n").textContent = S.passivas.length; $id("pas-box").hidden = !S.passivas.length;
}
function dmOwned(){ return (S.apt["Duro de Matar"] || 0) + freeApt("Duro de Matar"); }
function updDM(){
  var box = $id("dm"); if(!box){ return; }
  var n = dmOwned(); box.hidden = n <= 0; if(n <= 0){ return; }
  var rem = Math.max(0, n - (S.dmUsed || 0)), zero = +hp.value <= 0;
  $id("dm-n").textContent = rem + "/" + n;
  $id("dm-use").disabled = rem <= 0 || !zero;
  box.classList.toggle("alert", zero && rem > 0);
  var h = rem <= 0 ? "Sem usos restantes." : zero ? "Vida zerada: use agora para sobreviver com 1 de vida." : "Fica disponível quando a vida chegar a 0.";
  var hn = $id("dm-hint"); if(hn.textContent !== h){ hn.textContent = h; }
}
function useDM(){
  if(dmOwned() - (S.dmUsed || 0) <= 0 || +hp.value > 0){ return; }
  S.dmUsed = (S.dmUsed || 0) + 1;
  hp.max = Math.max(1, +hp.max); hp.value = 1; show();
}
function updPoints(){
  var lf = $id("pts-left"); if(!lf){ return; }
  var p = spentParts(S.classes), left = POINTS - p.total;
  lf.textContent = left;
  $id("pts").classList.toggle("full", left <= 0);
  $id("pts-det").textContent = "Gastos " + p.total + " de " + POINTS + " · Atributos " + p.at + " · Classes " + p.cl + " · Aptidões " + p.ap + " · Funções " + p.fn;
  var w = $id("pts-warn"), wt = "";
  if(left < 0){ wt = (-left) + " ponto" + (left === -1 ? "" : "s") + " acima do limite: compras bloqueadas."; }
  else if(left === 0){ wt = "Limite atingido: compras bloqueadas."; }
  if(w.textContent !== wt){ w.textContent = wt; }
  w.hidden = !wt;
  var nc = S.classes.length;
  if(ptsReg.poly){ ptsReg.poly.value = S.poly || ""; }
  ptsReg.cls.forEach(function(r){
    var on = S.classes.indexOf(r.c.n) > -1;
    r.card.hidden = !on; r.tile.hidden = on;
    r.tile.classList.toggle("blocked", left < CLASS_COST);
  });
  ptsReg.clsPick.hidden = !(nc === 0 || (nc === 1 && clsPick));
  ptsReg.clsAdd.hidden = nc !== 1;
  ptsReg.clsAdd.textContent = clsPick ? "Cancelar" : "+ Segunda classe (opcional)";
  ptsReg.apt.forEach(function(r){
    var a = r.a, paid = S.apt[a.n] || 0, fr = freeApt(a.n), owned = paid + fr, u = aptUnit(a);
    r.ct.textContent = owned;
    r.fr.textContent = fr ? "(" + fr + " grátis)" : "";
    r.cs.textContent = u + " pts" + (u < a.cost ? " (½)" : "");
    r.mn.disabled = paid <= 0;
    r.pl.classList.toggle("blocked", !!((a.max && owned >= a.max) || left < u));
    r.d.classList.toggle("owned", owned > 0);
  });
  document.querySelectorAll(".arrows .upb").forEach(function(b){ b.classList.toggle("blocked", left < 1); });
}

var S = {ident:{}, classes:[], apt:{}, act:{}}, BASE = {fo:0,des:0,agi:0,eng:0,vig:0,int:0};
var atkReg = [], uses = {}, nid = 1, awakened = false, reg = [], lastHM = null, lastEM = null;

function fromDef(){
  S = {ident: JSON.parse(JSON.stringify(DEF.ident)), ataques: [], classes: [], apt: {}};
  SECS.forEach(function(k){ S[k] = DEF[k].map(function(a){ return {id:nid++, n:a[0], c:a[1], d:a[2]}; }); });
}
fromDef();

function el(t, c){ var e = document.createElement(t); if(c){ e.className = c; } return e; }
function costEst(c){ var m = /(\d+)\s*EST/i.exec(c || ""); return m ? +m[1] : null; }
function costUses(c){ var m = /^\s*(\d+)\s*x/i.exec(c || ""); return m ? +m[1] : null; }

function makeEditable(e, ph, onInput){
  e.contentEditable = "true"; e.spellcheck = false;
  e.classList.add("ed"); e.setAttribute("data-ph", ph || "");
  e.addEventListener("input", function(){ if(e.textContent === ""){ e.innerHTML = ""; } onInput(e.textContent); });
  e.addEventListener("keydown", function(ev){ if(ev.key === "Enter"){ ev.preventDefault(); e.blur(); } });
  e.addEventListener("paste", function(ev){
    ev.preventDefault();
    var t = (ev.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " ");
    document.execCommand("insertText", false, t);
  });
  return e;
}

function bonus(){
  var out = {}, it = S.despertar[0];
  if(!awakened || !it){ return out; }
  var re = /([+\-−]?\s*\d+)\s*(FOR|DEX|AGI|ENG|VIG|INT)/gi, m;
  while((m = re.exec(it.d || ""))){
    var k = ABBR[m[2].toUpperCase()], n = parseInt(m[1].replace("−", "-").replace(/\s/g, ""), 10);
    out[k] = (out[k] || 0) + (isNaN(n) ? 0 : n);
  }
  return out;
}
function effAttrs(){
  var A = {}, B = bonus();
  Object.keys(BASE).forEach(function(k){ A[k] = BASE[k] + (B[k] || 0); });
  return A;
}
/* Vida máxima: Vigor × 20, +50 com Parrudo */
function hpMaxOf(vig){ return window.WW_REGRAS ? window.WW_REGRAS.hpMax(vig, S) : Math.max(0, vig * 20); }
/* Bônus automáticos das aptidões (Boxe, Atirador, Black Leg) e de onde vêm */
function aptB(k){ return window.WW_REGRAS ? (window.WW_REGRAS.aptBonus(S)[k] || 0) : 0; }
function aptFontes(k){
  var R = window.WW_REGRAS, f = []; if(!R){ return f; }
  var bx = R.aptN(S, "Boxe");
  if((k === "cc" || k === "esqv") && bx){ f.push(bx > 1 ? "Boxe ×" + bx : "Boxe"); }
  var bl = Math.min(3, R.aptN(S, "Black Leg")), at = Math.min(4, R.aptN(S, "Atirador"));
  if(k === "cc" && bl){ f.push(bl > 1 ? "Black Leg ×" + bl : "Black Leg"); }
  if(k === "cd" && at){ f.push(at > 1 ? "Atirador ×" + at : "Atirador"); }
  return f;
}
/* Acuidade (CC/CD) e Versátil (FS/TC): a chavinha só liga se a aptidão foi obtida */
function swApt(k){ return (k === "cc" || k === "cd") ? "Acuidade" : "Versátil"; }
function swOk(k){ var n = swApt(k); return ((parseInt(S.apt[n], 10) || 0) + freeApt(n)) > 0; }
function markDerived(){ var A = effAttrs(); lastHM = hpMaxOf(A.vig); lastEM = Math.max(0, A.eng * 5); }

function derivedOf(n, A){
  if(n.indexOf("(CC)") > -1){ return [5, SW.cc ? A.des : A.fo]; }
  if(n.indexOf("(CD)") > -1){ return [5, SW.cd ? A.fo : A.des]; }
  if(n.indexOf("(ESQV)") > -1){ return [5, A.agi]; }
  if(n === "Freestyle"){ return [4, SW.fs ? A.des : A.fo]; }
  if(n === "Técnica"){ return [2, SW.tc ? A.fo : A.des]; }
  return null;
}

var hp = document.getElementById("hp"), est = document.getElementById("est");
var hpc = document.getElementById("hpc"), hpm = document.getElementById("hpm");
var estc = document.getElementById("estc"), estm = document.getElementById("estm");

function syncGauges(){
  [[hp, hpc, hpm], [est, estc, estm]].forEach(function(g){
    var s = g[0];
    if(document.activeElement !== g[1]){ g[1].value = s.value; }
    if(document.activeElement !== g[2]){ g[2].value = s.max; }
    s.style.setProperty("--p", (+s.max > 0 ? 100 * s.value / s.max : 0) + "%");
  });
}
function bindGauge(s, cur, max){
  cur.addEventListener("input", function(){
    var v = parseInt(cur.value, 10); if(isNaN(v)){ return; }
    s.value = Math.max(0, Math.min(v, +s.max)); show();
  });
  max.addEventListener("input", function(){
    var v = parseInt(max.value, 10); if(isNaN(v) || v < 0){ return; }
    s.max = v; if(+s.value > v){ s.value = v; } show();
  });
  cur.addEventListener("change", show); max.addEventListener("change", show);
  s.addEventListener("input", show);
}
bindGauge(hp, hpc, hpm); bindGauge(est, estc, estm);

var lastAw = null;
function renderStats(){
  var A = effAttrs();
  var hm = hpMaxOf(A.vig), em = Math.max(0, A.eng * 5);
  if(hm !== lastHM){
    var awOff = lastAw === true && !awakened, dh = lastHM === null ? 0 : hm - lastHM;
    var oldHp = +hp.value, newHp = Math.max(0, oldHp + dh);
    if(awOff && oldHp > 0 && hm > 0){ newHp = Math.max(1, newHp); }
    lastHM = hm; hp.max = hm; hp.value = Math.min(hm, newHp);
  }
  if(em !== lastEM){
    var de = lastEM === null ? 0 : em - lastEM;
    var oldEst = +est.value;
    lastEM = em; est.max = em; est.value = Math.min(em, Math.max(0, oldEst + de));
  }
  lastAw = awakened;
  document.querySelectorAll(".stat").forEach(function(s){
    var n = s.querySelector(".n").textContent, v = s.querySelector(".v"), f = s.querySelector(".f");
    var val = null, base = null, d, db;
    if(KEYS[n]){ val = A[KEYS[n]]; base = BASE[KEYS[n]]; }
    else {
      d = derivedOf(n, A); db = derivedOf(n, BASE);
      if(d){
        var bk = bonusKey(n), bn = BONUS[bk] || 0, ab = aptB(bk);
        val = d[0] + d[1] + bn + ab; base = db[0] + db[1];
        if(f){ f.textContent = d[0] + " + " + d[1] + (bn ? " " + (bn < 0 ? "− " : "+ ") + Math.abs(bn) : "") + (ab ? " + " + ab + " (" + aptFontes(bk).join(", ") + ")" : ""); }
      }
    }
    if(val !== null){ v.textContent = val; v.classList.toggle("up", val > base); }
  });
  document.querySelectorAll(".sw input").forEach(function(i){
    var k = i.getAttribute("data-k"), ok = swOk(k);
    i.checked = !!SW[k];
    i.disabled = !ok && !SW[k];   // sem a aptidão: não liga (se já estava ligada, ainda dá para desligar)
    i.parentNode.classList.toggle("off", i.disabled);
    i.parentNode.title = i.disabled ? "Compre a aptidão " + swApt(k) + " para usar" : i.parentNode.getAttribute("data-t");
  });
  document.getElementById("desl").textContent = deslTxt(deslM(A.agi));
  syncGauges();
}

function addArrows(){
  document.querySelectorAll(".stat").forEach(function(s){
    var n = s.querySelector(".n").textContent, k = KEYS[n], bk = bonusKey(n);
    if(!k && !bk){ return; }
    s.classList.add("has-arrows");
    var box = el("div", "arrows");
    if(bk){ box.title = "Bônus de " + n; }
    [["▲", 1, "Aumentar "], ["▼", -1, "Diminuir "]].forEach(function(a){
      var b = el("button"); b.type = "button"; b.textContent = a[0]; b.setAttribute("aria-label", a[2] + (bk ? "bônus de " : "") + n);
      if(k && a[1] > 0){ b.classList.add("upb"); }
      b.addEventListener("click", function(){
        if(k){
          if(a[1] > 0 && !canSpend(1)){ return; }
          BASE[k] = Math.max(0, BASE[k] + a[1]);
        } else { BONUS[bk] += a[1]; }
        show();
      });
      box.appendChild(b);
    });
    s.appendChild(box);
  });
}

function addSwitches(){
  document.querySelectorAll(".stat").forEach(function(s){
    var n = s.querySelector(".n").textContent, k = bonusKey(n);
    if(k !== "cc" && k !== "cd" && k !== "fs" && k !== "tc"){ return; }
    var name = (k === "cc" || k === "cd") ? "Acuidade" : "Versátil";
    var lb = el("label", "sw"), i = el("input"), t = el("span", "trk"), tx = el("span", "lbl-t");
    i.type = "checkbox"; i.setAttribute("role", "switch"); i.setAttribute("data-k", k);
    i.setAttribute("aria-label", name + " em " + n);
    lb.title = k === "cc" ? "Ligado: soma Destreza em vez de Força" :
               k === "fs" ? "Ligado: soma Destreza em vez de Força" : "Ligado: soma Força em vez de Destreza";
    lb.setAttribute("data-t", lb.title);
    tx.textContent = name;
    i.addEventListener("change", function(){ if(i.checked && !swOk(k)){ i.checked = false; toast("Compre a aptidão " + name + " para usar."); return; } SW[k] = i.checked; show(); });
    lb.appendChild(i); lb.appendChild(t); lb.appendChild(tx);
    s.appendChild(lb);
  });
}

function refreshUI(){
  renderStats(); updPoints(); updDM(); updActs();
  document.body.classList.toggle("awake", awakened);
  document.getElementById("awake-tag").hidden = !awakened;
  document.getElementById("add-despertar").hidden = S.despertar.length > 0;
  var pl = isPlay();
  reg.forEach(function(r){
    var it = r.it, u = r.u, e = costEst(it.c), x = costUses(it.c), chip = "";
    u.classList.remove("on");
    if(r.sec === "despertar"){
      u.hidden = false; u.textContent = awakened ? "Encerrar" : "Despertar";
      u.classList.toggle("on", awakened);
      var gastou = pl && (actUsed("pad") > 0 || actUsed("mov") > 0);   // ação completa: precisa do turno inteiro
      u.disabled = !awakened && (+est.value < (e || 0) || gastou);
      u.title = awakened ? "Encerrar o despertar" : gastou ? "Ação completa: só no começo do turno, antes de gastar ações" : "Ação completa: gasta o turno inteiro";
      chip = e ? e + " EST" : "";
    } else if(e !== null){
      u.hidden = false; u.textContent = "Usar"; u.disabled = +est.value < e;
      chip = e + " EST";
    } else if(x !== null){
      if(uses[it.id] === undefined || uses[it.id] > x){ uses[it.id] = x; }
      u.hidden = false; u.textContent = pl ? "Usar" : "Usar (" + uses[it.id] + "/" + x + ")"; u.disabled = uses[it.id] <= 0;
      chip = "Usos " + uses[it.id] + "/" + x;
      var r1 = maestroTurnosBloq(it);   // Maestro dos turnos: só na 1ª rodada de um combate
      if(r1){ u.disabled = true; } u.title = r1;
    } else { u.hidden = true; chip = (it.c || "").trim(); }
    if(r.ch.textContent !== chip){ r.ch.textContent = chip; }
    r.ch.hidden = !chip;
  });
  if(pl){ placeSession(); updSession(); }
}

var ICON_D20 = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L21 7V17L12 22L3 17V7Z"/><path d="M12 7L17 15H7Z"/><path d="M12 2V7M21 7L17 15M3 7L7 15M12 22V15M21 17L17 15M3 17L7 15"/></svg>';
var ICON_SWORD = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5L9.5 14.5" stroke-width="2.6"/><path d="M6.5 11.5L12.5 17.5"/><path d="M8.5 15.5L4.5 19.5"/><circle cx="4" cy="20" r="1.2"/></svg>';
var BONUS = {cc:0, cd:0, esqv:0, fs:0, tc:0};
var SW = {cc:false, cd:false, fs:false, tc:false};
function bonusKey(n){
  if(n.indexOf("(CC)") > -1){ return "cc"; }
  if(n.indexOf("(CD)") > -1){ return "cd"; }
  if(n.indexOf("(ESQV)") > -1){ return "esqv"; }
  if(n === "Freestyle"){ return "fs"; }
  if(n === "Técnica"){ return "tc"; }
  return null;
}
/* Bônus no acerto vindo do combate: condições da peça desta ficha com "ac" (ex.: Ponto Fraco +8) */
function acCombate(){
  var row = window.WW_COMBATE, e = row && row.ativo && row.estado;
  var p = e && Array.isArray(e.parts) ? e.parts.filter(function(x){ return String(x.id) === String(CLOUD.id); })[0] : null;
  return p && Array.isArray(p.cond) ? p.cond.reduce(function(s, c){ return s + (parseInt(c && c.ac, 10) || 0); }, 0) : 0;
}
window.addEventListener("ww-combate", function(){ refreshUI(); rollAtkLabels(); });
function atkMod(t){
  var A = effAttrs(), ac = acCombate();
  return ac + (t === "CD" ? 5 + (SW.cd ? A.fo : A.des) + BONUS.cd + aptB("cd") : t === "FS" ? 4 + (SW.fs ? A.des : A.fo) + BONUS.fs : t === "TC" ? 2 + (SW.tc ? A.fo : A.des) + BONUS.tc : 5 + (SW.cc ? A.des : A.fo) + BONUS.cc + aptB("cc"));
}
/* Condições desta ficha no combate ativo (para a vantagem do Incentivar) */
function condsCombate(){
  var row = window.WW_COMBATE, e = row && row.ativo && row.estado;
  var p = e && Array.isArray(e.parts) ? e.parts.filter(function(x){ return String(x.id) === String(CLOUD.id); })[0] : null;
  return p && Array.isArray(p.cond) ? p.cond : [];
}
function fmtMod(n){ return (n < 0 ? "−" : "+") + Math.abs(n); }
function rollAtkLabels(){
  atkReg.forEach(function(r){ r.b.innerHTML = ICON_D20 + "d20 " + fmtMod(atkMod(r.it.t)); });
}

function snap(){
  var o = {S:S, BASE:BASE, BONUS:BONUS, SW:SW, seed2:true, calc2:true, uses:uses, nid:nid, aw:awakened,
    hp:hp.value, est:est.value, hpm:hp.max, estm:est.max};
  if(POINTS !== POINTS_PADRAO){ o.ptsMax = POINTS; }
  return o;
}
function save(){ CLOUD.save(snap()); }
function show(){ refreshUI(); rollAtkLabels(); save(); stSchedule(); }

function spend(n){ est.value = Math.max(0, +est.value - n); show(); }
/* ---- Música do despertar ---- */
var AWAKE_MUSIC = "overtaken.mp3", AWAKE_VOL = 0.2, FADE_IN_MS = 5000, FADE_OUT_MS = 1200;
var music = null, mctx = null, mgain = null, fadeT = null, muteBtn = null;
function setVol(v){ if(mgain){ mgain.gain.value = v; } else if(music){ music.volume = v; } }
function syncMute(){
  if(!muteBtn || !music){ return; }
  var t = music.muted ? "Ativar o som da música" : "Silenciar a música";
  muteBtn.textContent = music.muted ? "🔇" : "🔊"; muteBtn.title = t; muteBtn.setAttribute("aria-label", t);
}
function isPlay(){ return document.body.classList.contains("play"); }
function showMute(){
  if(!awakened || !isPlay()){ return; }
  if(!muteBtn){
    muteBtn = el("button", "mute-btn"); muteBtn.type = "button";
    muteBtn.addEventListener("click", function(){ if(music){ music.muted = !music.muted; syncMute(); } });
    document.body.appendChild(muteBtn);
  }
  syncMute(); muteBtn.hidden = false;
}
function hideMute(){ if(muteBtn){ muteBtn.hidden = true; } }
function ensureMusic(){
  if(music){ return music; }
  music = new Audio(); music.preload = "auto"; music.loop = false; music.src = AWAKE_MUSIC;
  music.addEventListener("playing", showMute);
  music.addEventListener("ended", function(){ clearInterval(fadeT); hideMute(); });
  music.addEventListener("error", hideMute);
  return music;
}
function playAwakeMusic(){
  if(!isPlay()){ return; }
  try {
    var a = ensureMusic(); clearInterval(fadeT);
    var AC = window.AudioContext || window.webkitAudioContext;
    if(AC && !mgain){
      try { mctx = new AC(); mgain = mctx.createGain(); mctx.createMediaElementSource(a).connect(mgain); mgain.connect(mctx.destination); }
      catch(e){ mgain = null; }
    }
    if(mctx && mctx.state === "suspended"){ mctx.resume(); }
    a.pause(); a.currentTime = 0; a.muted = false; a.volume = mgain ? 1 : 0; setVol(0);
    var pr = a.play(); if(pr && pr.catch){ pr.catch(hideMute); }
    var t0 = Date.now();
    fadeT = setInterval(function(){
      var k = Math.min(1, (Date.now() - t0) / FADE_IN_MS);
      setVol(AWAKE_VOL * k * k);
      if(k >= 1){ clearInterval(fadeT); }
    }, 80);
  } catch(e){}
}
function stopAwakeMusic(){
  hideMute();
  if(!music || music.paused){ return; }
  clearInterval(fadeT);
  var v0 = mgain ? mgain.gain.value : music.volume, t0 = Date.now();
  fadeT = setInterval(function(){
    var k = Math.min(1, (Date.now() - t0) / FADE_OUT_MS);
    setVol(v0 * (1 - k));
    if(k >= 1){ clearInterval(fadeT); music.pause(); music.currentTime = 0; }
  }, 60);
}

document.addEventListener("ww-mode", function(){
  if(isPlay() && awakened){ if(!music || music.paused){ playAwakeMusic(); } }
  else { stopAwakeMusic(); }
});

/* Despertar é ação completa: precisa do turno inteiro livre e gasta todas as ações padrão e de movimento.
   Encerrar o despertar não gasta nada. */
function toggleAwake(){
  if(!awakened){
    var e = costEst((S.despertar[0] || {}).c) || 0;
    if(+est.value < e){ return; }
    if(isPlay() && (actUsed("pad") > 0 || actUsed("mov") > 0)){
      toast("Despertar é uma ação completa: só dá para usar no começo do turno, antes de gastar qualquer ação.");
      return;
    }
    est.value = +est.value - e; awakened = true; playAwakeMusic();
    S.act.padUsed = actMax("pad"); S.act.movUsed = actMax("mov"); actHist = [];
  } else { awakened = false; stopAwakeMusic(); }
  show();
}

/* Maestro dos turnos só pode ser usado na 1ª rodada de um combate ativo: devolve o motivo do bloqueio ("" = pode) */
function maestroTurnosBloq(it){
  if(!it || it.n !== "Maestro dos turnos" || it.cls !== "Maestro"){ return ""; }
  var row = window.WW_COMBATE, e = row && row.ativo && row.estado;
  if(!e){ return "Só na 1ª rodada de um combate"; }
  return (parseInt(e.round, 10) || 1) === 1 ? "" : "Só na 1ª rodada do combate (agora é a rodada " + e.round + ")";
}
function mkItem(sec, it){
  var d = el("div", "item" + (sec === "despertar" ? " awake" : ""));
  var h = el("div", "head");
  var nm = makeEditable(el("span", "nm"), "nome", function(v){ it.n = v; if(sec === "tecnicas"){ updFxRows(); } save(); });
  nm.textContent = it.n;
  var cs = makeEditable(el("span", "cost"), "custo", function(v){ it.c = v; refreshUI(); save(); });
  cs.textContent = it.c;
  var u = el("button", "use"); u.type = "button";
  u.addEventListener("click", function(){
    if(sec === "despertar"){ toggleAwake(); return; }
    var e = costEst(it.c), x = costUses(it.c);
    if(e !== null){ spend(e); }
    else if(x !== null && uses[it.id] > 0){
      var r1 = maestroTurnosBloq(it); if(r1){ toast(r1 + "."); return; }
      uses[it.id]--; show();
    }
  });
  var ex = el("button", "ico exp"); ex.type = "button"; ex.textContent = "▾"; ex.setAttribute("aria-label", "Mostrar descrição");
  ex.addEventListener("click", function(){ d.classList.toggle("open"); });
  var dl = el("button", "ico del"); dl.type = "button"; dl.textContent = "✕"; dl.setAttribute("aria-label", "Excluir " + it.n);
  dl.addEventListener("click", function(){
    if(!confirmaExcluir(sec, it)){ return; }
    S[sec] = S[sec].filter(function(x){ return x !== it; });
    delete uses[it.id];
    if(sec === "despertar"){ awakened = false; stopAwakeMusic(); }
    renderAll(); show();
  });
  var ch = el("span", "chip"); ch.hidden = true;
  h.appendChild(nm); h.appendChild(cs); h.appendChild(ch); h.appendChild(u); h.appendChild(ex); h.appendChild(dl);
  var w = el("div", "desc"), i = el("div");
  var p = makeEditable(el("p"), "descrição", function(v){ it.d = v; if(sec === "despertar"){ refreshUI(); } save(); });
  p.classList.remove("ed"); p.textContent = it.d;
  if(sec === "despertar"){
    var ar = el("div", "act-row"); ar.textContent = "Tipo de ação: Ação completa (gasta o turno inteiro)";
    i.appendChild(ar);
  } else if(sec !== "passivas"){ i.appendChild(mkActRow(it)); }
  if(sec === "tecnicas"){ i.appendChild(mkFxRow(it)); }
  i.appendChild(p); w.appendChild(i);
  d.appendChild(h); d.appendChild(w);
  reg.push({sec:sec, it:it, u:u, ch:ch, d:d});
  return d;
}

/* Discord: tudo passa pelo bot (window.WW_DISCORD, em common.js). Os canais são escolhidos
   pelo mestre na tela de Fichas. Aqui cada um só liga ou desliga o envio neste navegador. */
var DCON = "wanted-warriors-discord-rolagens", STON = "wanted-warriors-discord-status-on";
var DC_ON = true, ST_ON = true, DCFG = null, FCANAL = "";   // FCANAL: canal de status próprio desta ficha
try {
  DC_ON = localStorage.getItem(DCON) !== "0";
  ST_ON = localStorage.getItem(STON) !== "0";
  // a versão antiga guardava URLs de webhook: não servem mais
  localStorage.removeItem("wanted-warriors-discord"); localStorage.removeItem("wanted-warriors-discord-status"); localStorage.removeItem("wanted-warriors-discord-status-msg");
} catch(e){}
var stBusy = false, stDirty = false, stLast = "", stTimer = null;
function charName(){ return (S.ident && S.ident.nome || "").trim() || "Personagem"; }
function dcBot(){ return window.WW_DISCORD || null; }
function dcRolagens(){ return DC_ON && !!(DCFG && DCFG.canal_rolagens) && !!dcBot(); }
function stCanal(){ return FCANAL || (DCFG && DCFG.canal_status) || ""; }
function dcStatus(){ return ST_ON && !!stCanal() && !!dcBot(); }
function dcPost(text){
  if(!dcBot()){ return Promise.reject(new Error("bot indisponível.")); }
  return dcBot().enviar("rolagem", {ficha: CLOUD.id, texto: text.slice(0, 1900)});
}
function dcSend(text, resEl){
  if(!dcRolagens()){ return; }
  var n = el("span", "dc"); n.textContent = "Enviando ao Discord…"; resEl.appendChild(n);
  dcPost(text).then(function(){ n.textContent = "Enviado ao Discord ✓"; })
    .catch(function(e){ n.textContent = "Falha ao enviar ao Discord: " + e.message; });
}

function stSay(t, c){
  var e = document.getElementById("st-st"); if(!e){ return; }
  e.textContent = t; e.className = "st" + (c ? " " + c : "");
}
function stBar(c, m){
  var n = m > 0 ? Math.round(10 * Math.max(0, Math.min(c, m)) / m) : 0;
  return new Array(n + 1).join("▓") + new Array(11 - n).join("░");
}
function stText(){
  return "**" + charName() + "**\n❤️ Vida: " + hp.value + "/" + hp.max + " " + stBar(+hp.value, +hp.max) +
    "\n⚡ Estamina: " + est.value + "/" + est.max + " " + stBar(+est.value, +est.max) +
    "\n" + (awakened ? "🔥 **Despertado**" : "Estado: normal");
}
function stRun(force){
  if(!dcStatus()){ return Promise.resolve(); }
  if(stBusy){ stDirty = true; return Promise.resolve(); }
  var txt = stText();
  if(!force && txt === stLast){ return Promise.resolve(); }
  stBusy = true;
  return dcBot().enviar("status", {ficha: CLOUD.id, texto: txt}).then(function(){
    stLast = txt;
    var d = new Date(), z = function(n){ return (n < 10 ? "0" : "") + n; };
    stSay("Status atualizado às " + z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds()) + ".", "ok");
  }).catch(function(e){ stSay("Falha ao atualizar o status: " + e.message, "err"); })
    .then(function(){ stBusy = false; if(stDirty){ stDirty = false; stSchedule(); } });
}
function stSchedule(){
  if(!dcStatus()){ return; }
  clearTimeout(stTimer);
  stTimer = setTimeout(function(){ stRun(false); }, 1000);
}

function die(n){
  try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n + 1; }
  catch(e){ return Math.floor(Math.random() * n) + 1; }
}
/* Crítico: 19 ou 20 no d20. Acerto garantido e o dano rola 2 dados a mais (1d10 → 3d10). */
var CRIT_TXT = "Crítico! Acerto garantido e +2 dados de dano";
function isCrit(r){ return r >= 19; }
function parseDmg(txt){
  var m = /(?:^|[^A-Za-zÀ-ÿ\d])(\d*)\s*d\s*(\d+)(?!\d)\s*(?:([+\-−])\s*(\d+))?/i.exec(txt || "");
  if(!m){ return null; }
  var n = m[1] === "" ? 1 : +m[1], sd = +m[2], flat = m[4] ? (m[3] === "+" ? +m[4] : -m[4]) : 0;
  if(n < 1 || n > 100 || sd < 2){ return null; }
  return {n:n, sides:sd, flat:flat};
}
function mkAttack(it){
  var d = el("div", "item atk");
  var h = el("div", "head");
  var nm = makeEditable(el("span", "nm"), "nome", function(v){ it.n = v; save(); });
  nm.textContent = it.n;
  var tp = el("select", "tp"); tp.setAttribute("aria-label", "Tipo do ataque");
  [["CC","CC"],["CD","CD"],["FS","FS"],["TC","TC"]].forEach(function(o){
    var op = el("option"); op.value = o[0]; op.textContent = o[1]; tp.appendChild(op);
  });
  tp.value = it.t || "CC";
  var dm = el("span", "dm"); dm.title = "Dano lido da descrição";
  function updDm(){
    var q = parseDmg(it.d) || parseDmg(it.dm);
    dm.textContent = q ? q.n + "d" + q.sides + (q.flat ? fmtMod(q.flat) : "") : "sem dano";
  }
  updDm();
  var res = el("div", "res"); res.setAttribute("aria-live", "polite"); res.hidden = true;
  var b = el("button", "roll"); b.type = "button";
  var bd = el("button", "roll dmg"); bd.type = "button"; bd.innerHTML = ICON_SWORD + "Dano"; bd.title = "Rolar dano"; b.title = "Rolar ataque";
  var critNext = false;
  function dmgLabel(){ bd.innerHTML = ICON_SWORD + (critNext ? "Dano +2d" : "Dano"); bd.title = critNext ? "Crítico: o dano rola 2 dados a mais" : "Rolar dano"; }
  tp.addEventListener("change", function(){ it.t = tp.value; show(); });
  b.addEventListener("click", function(){
    var vt = window.WW_REGRAS ? window.WW_REGRAS.vantagem(S, it.t, condsCombate()) : {dados: 1, fontes: [], contra: []};
    var rr = window.WW_REGRAS ? window.WW_REGRAS.d20(vt.dados, die, vt.menor) : {r: die(20), rolls: []};
    var r = rr.r, m = atkMod(it.t), tot = r + m, cr = isCrit(r);
    var dN = vt.dados > 1 ? vt.dados + "d20" : "d20", dL = vt.dados > 1 ? rr.rolls.join(", ") + " → " + r : String(r);
    var vTxt = window.WW_REGRAS ? window.WW_REGRAS.vantagemTxt(vt) : "";
    critNext = cr; dmgLabel();
    var cls = cr ? "crit" : r === 1 ? "fail" : "";
    res.innerHTML = it.t + " · " + dN + " [<span class=\"" + cls + "\">" + dL + "</span>] " + fmtMod(m) + " = <b>" + tot + "</b>";
    if(vTxt){ var vl = el("span", "ex"); vl.textContent = vTxt; vl.style.color = "var(--gold)"; res.appendChild(vl); }
    if(cr || r === 1){
      var ln = el("span", "ex " + (cr ? "crit" : "fail"));
      ln.textContent = cr ? CRIT_TXT : "Falha crítica...";
      res.appendChild(ln);
    }
    res.hidden = false;
    dcSend("🎲 **" + charName() + "** — " + it.n + " (" + it.t + "): " + dN + " [" + dL + "] " + fmtMod(m) + " = **" + tot + "**" +
      (vTxt ? "\n-# " + vTxt : "") + (cr ? "\n✨ " + CRIT_TXT : r === 1 ? "\n💀 Falha crítica..." : ""), res);
  });
  bd.addEventListener("click", function(){
    var p = parseDmg(it.d) || parseDmg(it.dm);
    if(!p){ res.textContent = "Nenhum dado de dano na descrição (escreva por exemplo 2d6+3)."; res.hidden = false; return; }
    var crit = critNext, nd = crit ? p.n + 2 : p.n, rolls = [], sum = 0, i, dmgTxt;
    if(crit){ critNext = false; dmgLabel(); }
    for(i = 0; i < nd; i++){ var x = die(p.sides); rolls.push(x); sum += x; }
    var tot = sum + p.flat;
    res.innerHTML = "Dano " + p.n + "d" + p.sides + (p.flat ? fmtMod(p.flat) : "") +
      (crit ? " <span class=\"crit\">(crítico: " + nd + "d" + p.sides + ")</span>" : "") +
      " [" + rolls.join(", ") + "]" + (p.flat ? " " + fmtMod(p.flat) : "") + " = <b>" + tot + "</b>";
    dmgTxt = "⚔️ **" + charName() + "** — " + it.n + ": dano " + nd + "d" + p.sides + " [" + rolls.join(", ") + "]" +
      (p.flat ? " " + fmtMod(p.flat) : "") + " = **" + tot + "**" + (crit ? "\n✨ Crítico: +2 dados de dano" : "");
    res.hidden = false;
    dcSend(dmgTxt, res);
  });
  var ex = el("button", "ico exp"); ex.type = "button"; ex.textContent = "▾"; ex.setAttribute("aria-label", "Mostrar descrição");
  ex.addEventListener("click", function(){ d.classList.toggle("open"); });
  var dl = el("button", "ico del"); dl.type = "button"; dl.textContent = "✕"; dl.setAttribute("aria-label", "Excluir " + it.n);
  dl.addEventListener("click", function(){
    if(!confirmaExcluir("ataques", it)){ return; }
    S.ataques = S.ataques.filter(function(x){ return x !== it; });
    renderAll(); show();
  });
  h.appendChild(nm); h.appendChild(tp); h.appendChild(dm); h.appendChild(b); h.appendChild(bd); h.appendChild(ex); h.appendChild(dl);
  var w = el("div", "desc"), i2 = el("div");
  var p = makeEditable(el("p"), "dano e efeitos do ataque", function(v){ it.d = v; updDm(); save(); });
  p.classList.remove("ed"); p.textContent = it.d || "";
  i2.appendChild(mkActRow(it));
  i2.appendChild(p);
  w.appendChild(i2);
  d.appendChild(h); d.appendChild(w); d.appendChild(res);
  atkReg.push({it:it, b:b});
  return d;
}

function rootFor(sec, it){
  if(isPlay()){
    if(sec === "passivas"){ return document.getElementById("grp-passivas"); }
    return document.getElementById("grp-" + (ACT_KEYS.indexOf(it.act) > -1 ? it.act : "padrao"));
  }
  return document.getElementById(sec);
}
function renderAll(){
  atkReg = [];
  ["ataques"].concat(SECS, ["grp-padrao", "grp-mov", "grp-livre", "grp-spent", "grp-passivas"]).forEach(function(id){ document.getElementById(id).innerHTML = ""; });
  S.ataques.forEach(function(it){ rootFor("ataques", it).appendChild(mkAttack(it)); });
  reg = [];
  SECS.forEach(function(sec){
    S[sec].forEach(function(it){ rootFor(sec, it).appendChild(mkItem(sec, it)); });
  });
  /* No modo sessão nada é editável: só usar e rolar */
  if(isPlay()){
    document.querySelectorAll("#session [contenteditable]").forEach(function(e){ e.contentEditable = "false"; e.classList.remove("ed"); });
  }
}

function addItem(sec){
  if(sec === "ataques"){
    S.ataques.push({id:nid++, n:"Novo ataque", t:"CC", d:"Dano: 1d6. Descreva os efeitos do ataque."});
    renderAll(); show();
    var an = document.querySelector("#ataques .item:last-child .nm");
    if(an){
      an.focus();
      var r0 = document.createRange(); r0.selectNodeContents(an);
      var s0 = window.getSelection(); s0.removeAllRanges(); s0.addRange(r0);
    }
    return;
  }
  var t = NEW[sec];
  S[sec].push({id:nid++, n:t[0], c:t[1], d:t[2]});
  renderAll(); show();
  var nm = document.querySelector("#" + sec + " .item:last-child .nm");
  if(nm){
    nm.focus();
    var r = document.createRange(); r.selectNodeContents(nm);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }
}
document.querySelectorAll("[data-add]").forEach(function(b){
  b.addEventListener("click", function(){ addItem(b.getAttribute("data-add")); });
});

function resetUses(secs){
  secs.forEach(function(sec){
    S[sec].forEach(function(it){ var x = costUses(it.c); if(x !== null){ uses[it.id] = x; } });
  });
}
document.getElementById("reset-uses").addEventListener("click", function(){ resetUses(["ativas"]); show(); });
(function(){
  var btn = document.getElementById("dc-btn"), pn = document.getElementById("dc-panel"),
      con = document.getElementById("dc-on"), son = document.getElementById("st-on"), st = document.getElementById("dc-st");
  function say(t, c){ st.textContent = t; st.className = "st" + (c ? " " + c : ""); }
  function sync(){ btn.classList.toggle("on", dcRolagens() || dcStatus()); }
  function idle(){
    if(!dcBot()){ say("O bot do Discord não está disponível nesta página.", "err"); }
    else if(!DCFG){ say("O bot do Discord ainda não foi configurado no Supabase (veja o PASSO-A-PASSO)."); }
    else if(!DCFG.canal_rolagens){ say("O mestre ainda não escolheu o canal de rolagens (tela de Fichas → Discord)."); }
    else if(!DC_ON){ say("Rolagens desta ficha não vão para o Discord neste navegador."); }
    else { say("Ataques e danos rolados aqui vão para o canal de rolagens.", "ok"); }
    son.disabled = !stCanal();
    if(!stCanal()){ stSay("Cole o link do canal desta ficha e clique em “Salvar canal” para ligar o status."); }
    else if(!ST_ON){ stSay("Status desligado neste navegador."); }
    else if(!stLast){
      stSay(FCANAL ? "Status ligado no canal desta ficha: a mensagem é atualizada quando Vida, Estamina ou Despertado mudam."
                   : "Status ligado no canal padrão do mestre (esta ficha não tem canal próprio).", "ok");
    }
  }
  var sci = document.getElementById("st-canal"), scb = document.getElementById("st-canal-save");
  con.checked = DC_ON; son.checked = ST_ON;
  con.disabled = son.disabled = true; scb.disabled = true;
  sync(); idle();
  if(dcBot()){
    Promise.all([dcBot().canais(), dcBot().canalFicha(CLOUD.id)]).then(function(r){
      DCFG = r[0]; FCANAL = r[1]; sci.value = FCANAL;
      con.disabled = !(DCFG && DCFG.canal_rolagens); scb.disabled = !DCFG;
      sync(); idle(); stRun(false);
    });
  }
  scb.addEventListener("click", function(){
    var id = dcBot().canalId(sci.value);
    if(id === null){ stSay("Isso não é um link de canal do Discord. No Discord: botão direito no canal → Copiar link.", "err"); sci.focus(); return; }
    if(id === FCANAL){ stSay(id ? "Esse já é o canal desta ficha." : "Esta ficha já usa o canal padrão.", "ok"); return; }
    scb.disabled = true; stSay("Salvando o canal…");
    dcBot().enviar("canal_ficha", {ficha: CLOUD.id, canal: id}).then(function(){
      FCANAL = id; sci.value = id; stLast = ""; clearTimeout(stTimer);
      sync(); idle();
      if(dcStatus()){ stSay("Canal salvo ✓ Enviando o status para lá…", "ok"); stRun(true); }
      else { stSay(id ? "Canal salvo ✓" : "Canal removido. Esta ficha volta a usar o canal padrão, se o mestre tiver um.", "ok"); }
    }).catch(function(e){ stSay("Não foi possível salvar o canal: " + e.message, "err"); })
      .then(function(){ scb.disabled = false; });
  });
  sci.addEventListener("keydown", function(ev){ if(ev.key === "Enter"){ ev.preventDefault(); scb.click(); } });
  btn.addEventListener("click", function(){
    pn.hidden = !pn.hidden; btn.setAttribute("aria-expanded", String(!pn.hidden));
  });
  con.addEventListener("change", function(){
    DC_ON = con.checked;
    try { localStorage.setItem(DCON, DC_ON ? "1" : "0"); } catch(e){}
    sync(); idle();
  });
  document.getElementById("dc-test").addEventListener("click", function(){
    if(!(DCFG && DCFG.canal_rolagens)){ idle(); return; }
    say("Enviando teste…");
    dcPost("✅ Ficha **" + charName() + "** conectada ao Discord.")
      .then(function(){ say("Teste enviado com sucesso. Confira o canal de rolagens.", "ok"); })
      .catch(function(e){ say("Falha no teste: " + e.message, "err"); });
  });
  son.addEventListener("change", function(){
    ST_ON = son.checked;
    try { localStorage.setItem(STON, ST_ON ? "1" : "0"); } catch(e){}
    clearTimeout(stTimer); stLast = "";
    sync();
    if(ST_ON){ stSay("Enviando status…"); stRun(true); }
    else if(dcBot()){
      dcBot().enviar("status_remover", {ficha: CLOUD.id})
        .then(function(){ stSay("Status desligado. A mensagem de status foi apagada do canal."); })
        .catch(function(e){ stSay("Status desligado, mas não deu para apagar a mensagem: " + e.message, "err"); });
    }
  });
})();
(function(){
  var KEYP = "wanted-warriors-portrait";
  var box = document.getElementById("portrait"), img = document.getElementById("pt-img"),
      ph = document.getElementById("pt-ph"), chg = document.getElementById("pt-chg"),
      file = document.getElementById("pt-file"), rm = document.getElementById("pt-rm");
  function setImg(src){
    var has = !!src;
    if(has){ img.src = src; } else { img.removeAttribute("src"); }
    img.hidden = !has; chg.hidden = !has; rm.hidden = !has; ph.hidden = has;
    box.classList.toggle("has", has);
  }
  var cur = CLOUD.portrait || "";
  setImg(cur);
  CLOUD.onPortrait = function(p){ cur = p || ""; setImg(cur); };   // trocada em outro lugar
  /* A imagem vai para o Storage do Supabase (pasta "retratos") e a ficha guarda só o endereço.
     Se a pasta ainda não existir (fase3.sql não rodado), guarda dentro da ficha, como antes. */
  function guardar(blob, dataUrl){
    var old = cur;
    return (CLOUD.uploadPortrait ? CLOUD.uploadPortrait(blob) : Promise.reject(new Error("sem Storage"))).then(function(url){
      cur = url;
      return CLOUD.savePortrait(url).then(function(ok){
        if(ok === false){ CLOUD.removeStored(url); cur = old; return false; }   // não gravou na ficha: some com a nova
        if(old && old !== url){ CLOUD.removeStored(old); }
        return true;
      });
    }, function(e){
      if(!dataUrl){ return false; }
      cur = dataUrl;
      toast("A imagem foi salva dentro da ficha: o armazenamento de imagens ainda não está pronto (" + (e && e.message || e) + ").");
      return CLOUD.savePortrait(dataUrl).then(function(ok){ if(ok !== false && old && CLOUD.removeStored){ CLOUD.removeStored(old); } return ok !== false; });
    });
  }
  rm.addEventListener("click", function(ev){
    ev.preventDefault(); ev.stopPropagation();
    if(!window.confirm("Remover a imagem do personagem?")){ return; }
    var old = cur; cur = "";
    CLOUD.savePortrait("").then(function(ok){ if(ok !== false && CLOUD.removeStored){ CLOUD.removeStored(old); } });
    setImg(""); file.value = "";
  });
  file.addEventListener("change", function(){
    var f = file.files && file.files[0];
    if(!f){ return; }
    if(f.type.indexOf("image/") !== 0){ alert("Escolha um arquivo de imagem."); file.value = ""; return; }
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function(){
      var MAX = 600, k = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
      var c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var data = c.toDataURL("image/webp", 0.88), type = "image/webp";
      if(data.indexOf("data:image/webp") !== 0){ data = c.toDataURL("image/jpeg", 0.88); type = "image/jpeg"; }
      setImg(data);   // mostra na hora; o endereço definitivo chega depois do envio
      file.value = "";
      c.toBlob(function(blob){ guardar(blob || dataToBlob(data), data); }, type, 0.88);
    };
    im.onerror = function(){ URL.revokeObjectURL(url); alert("Não foi possível ler essa imagem."); file.value = ""; };
    im.src = url;
  });
  function dataToBlob(d){
    var m = /^data:([^;,]+);base64,(.*)$/.exec(d || ""); if(!m){ return null; }
    var bin = atob(m[2]), a = new Uint8Array(bin.length);
    for(var i = 0; i < bin.length; i++){ a[i] = bin.charCodeAt(i); }
    return new Blob([a], {type: m[1]});
  }
  /* Imagem antiga guardada dentro da ficha: passa para o Storage sozinha, uma vez.
     Se não der (sem a pasta, sem internet), fica como está. */
  if(/^data:image\//.test(cur) && CLOUD.uploadPortrait){
    var b0 = null; try { b0 = dataToBlob(cur); } catch(e){}
    if(b0){
      setTimeout(function(){
        if(!/^data:image\//.test(cur)){ return; }
        var old0 = cur;
        CLOUD.uploadPortrait(b0).then(function(u){
          if(cur !== old0){ CLOUD.removeStored(u); return; }   // a imagem foi trocada nesse meio-tempo
          return CLOUD.savePortrait(u).then(function(ok){
            if(ok === false){ CLOUD.removeStored(u); return; }
            cur = u; setImg(cur);
          });
        }, function(){ cur = old0; });
      }, 1500);
    }
  }
})();

hp.max = hpMaxOf(BASE.vig); hp.value = hp.max;
est.max = BASE.eng * 5; est.value = est.max;
markDerived();

/* Carrega os dados salvos (na abertura e quando chega uma versão nova de outro lugar) */
function loadSaved(sv){
  if(!(sv && sv.S && SECS.every(function(k){ return Array.isArray(sv.S[k]); }))){ return false; }
  S = sv.S; S.ident = S.ident || {}; S.ataques = Array.isArray(S.ataques) ? S.ataques : [];
  if(sv.BASE){ Object.keys(BASE).forEach(function(k){ if(typeof sv.BASE[k] === "number"){ BASE[k] = Math.max(0, sv.BASE[k]); } }); }
  if(sv.BONUS){ Object.keys(BONUS).forEach(function(k){ if(typeof sv.BONUS[k] === "number"){ BONUS[k] = sv.BONUS[k]; } }); }
  if(sv.SW){ Object.keys(SW).forEach(function(k){ if(typeof sv.SW[k] === "boolean"){ SW[k] = sv.SW[k]; } }); }
  else if(BONUS.cc === 15){ BONUS.cc = 0; }
  uses = sv.uses || {}; nid = sv.nid || 1000;
  var pm = parseInt(sv.ptsMax, 10); POINTS = pm > 0 ? pm : POINTS_PADRAO;
  if(!sv.seed2){
    ["despertar", "ativas", "passivas"].forEach(function(k){
      if(!S[k].length){ S[k] = DEF[k].map(function(a){ return {id:nid++, n:a[0], c:a[1], d:a[2]}; }); }
    });
  }
  awakened = !!sv.aw && S.despertar.length > 0;
  if(+sv.hpm > 0){ hp.max = sv.hpm; } if(+sv.estm > 0){ est.max = sv.estm; }
  hp.value = sv.hp; est.value = sv.est;
  if(!sv.calc2){ calc2Pend = true; }   // ficha de antes do cálculo novo: recalcula quando tudo estiver carregado
  markDerived();
  return true;
}
/* A ficha foi ajustada sozinha ao abrir (ex.: habilidade de classe mudou de passiva para ativa):
   grava assim que a ficha estiver pronta para salvar na nuvem. */
var migT = null, calc2Pend = false;
/* Recalcula uma vez as fichas antigas (Atualização 18):
   CC e CD voltam a ser só base + atributo (Boxe, Atirador e Black Leg agora somam sozinhos; a chavinha fica como estava)
   e a vida máxima vira Vigor × 20 (+50 com Parrudo), mexendo na vida atual pela mesma diferença. NPCs ficam como estão. */
function migrarCalc2(){
  if(!calc2Pend){ return; }
  calc2Pend = false;
  if(CLOUD.npc){ salvarMigracao(); return; }
  try { normalizeS(); } catch(e){}
  BONUS.cc = 0; BONUS.cd = 0;
  var nm = hpMaxOf(effAttrs().vig), om = +hp.max || 0;
  hp.max = nm; hp.value = Math.max(0, Math.min(nm, (+hp.value || 0) + (nm - om)));
  markDerived();
  salvarMigracao();
}
function salvarMigracao(){
  clearTimeout(migT);
  migT = setTimeout(function w(){ if(CLOUD.armed){ save(); } else { migT = setTimeout(w, 500); } }, 300);
}
function normalizeS(){
  S.classes = Array.isArray(S.classes) ? S.classes.filter(function(c, i, a){ return classObj(c) && a.indexOf(c) === i; }).slice(0, MAX_CLASSES) : [];
  if(!S.apt || typeof S.apt !== "object" || Array.isArray(S.apt)){ S.apt = {}; }
  if(POLY.indexOf(S.poly) < 0 || S.classes.indexOf("Infantaria") < 0){ S.poly = ""; }
  S.dmUsed = Math.max(0, parseInt(S.dmUsed, 10) || 0);
  if(!S.act || typeof S.act !== "object" || Array.isArray(S.act)){ S.act = {}; }
  if(window.WW_REGRAS){ window.WW_REGRAS.imprudente(S); }   // Imprudente: 2 ações de movimento por padrão
  ["pad", "mov"].forEach(function(k){
    var m = parseInt(S.act[k + "Max"], 10), u = parseInt(S.act[k + "Used"], 10);
    S.act[k + "Max"] = isNaN(m) ? 1 : Math.max(0, Math.min(9, m));
    S.act[k + "Used"] = isNaN(u) ? 0 : Math.max(-9, Math.min(u, S.act[k + "Max"]));   // negativo = ações extras ganhas (ex.: Blitzkrieg)
  });
  APTS.forEach(function(a){ var v = parseInt(S.apt[a.n], 10); S.apt[a.n] = isNaN(v) || v < 0 ? 0 : v; });
  if(reclassify()){ salvarMigracao(); }
  /* Ação que cada habilidade ativa de classe gasta (Atualização 21): aplica uma vez nas fichas existentes;
     depois o tipo de ação pode ser mudado à mão na ficha */
  if(!(S.actV >= 1)){
    S.ativas.forEach(function(x){
      var c = x && x.cls ? classObj(x.cls) : null, def = c ? c.items.filter(function(a){ return a[0] === "ativas" && a[1] === x.n; })[0] : null;
      if(def && def[4] && x.act !== def[4]){ x.act = def[4]; }
    });
    S.actV = 1; salvarMigracao();
  }
  /* Textos antigos do Combatente: Bloquear agressivo e Determinação +1 agora são aptidões grátis */
  S.passivas.forEach(function(x){
    if(x.cls === "Combatente" && x.d === "+1 ponto de determinação."){ x.d = "+1 ponto de determinação: ganha mais uma aptidão Duro de Matar grátis."; }
    if(x.cls === "Combatente" && x.d === "Pode usar Bloquear Agressivo em batalhas 1 contra 1."){ x.d = "Ganha a aptidão Bloqueio Agressivo grátis. O contador de pontos já aplica."; }
  });
}
try { loadSaved(CLOUD.data || null); } catch(e){}
migrarCalc2();
normalizeS();
/* Ficha nova (sem dados ainda): usa o nome dado na criação, ex.: "Novo NPC" */
if(!CLOUD.data && CLOUD.nome && !S.ident.nome){ S.ident.nome = CLOUD.nome; }
/* NPC: sem limite de pontos e com a etiqueta "NPC" */
if(CLOUD.npc){
  document.body.classList.add("npc");
  var npcT = el("span", "npc-tag"); npcT.textContent = "NPC"; npcT.title = "Ficha de NPC: só o mestre vê, sem limite de pontos";
  var h1n = document.querySelector("h1.ed-id"); if(h1n && h1n.parentNode){ h1n.parentNode.insertBefore(npcT, h1n.nextSibling); }
  document.title = "NPC – Wanted Warriors";
}

/* Ficha ao vivo (ficha.html): o estado atual, para juntar com o que mudou em outro lugar,
   e como mostrar uma versão juntada sem recarregar a página. */
CLOUD.snapshot = snap;
CLOUD.apply = function(sv){
  /* Só redesenha as listas se elas mudaram: assim quem está digitando não perde o cursor
     quando o mestre muda só a Vida, a Estamina ou as ações */
  function lists(){ return JSON.stringify([S.ataques, S.tecnicas, S.despertar, S.ativas, S.passivas, S.classes, S.poly]); }
  var before = lists(), wasAw = awakened, oldS = S;
  try { if(!loadSaved(JSON.parse(JSON.stringify(sv)))){ return; } } catch(e){ S = oldS; return; }
  normalizeS();
  if(lists() !== before){ renderAll(); }
  else {
    // mesmas listas: mantém os mesmos objetos, porque os botões e campos da tela apontam para eles
    ["ataques"].concat(SECS).forEach(function(k){ S[k] = oldS[k]; });
  }
  document.querySelectorAll(".ed-id").forEach(function(e){
    var k = e.getAttribute("data-k"), v = S.ident[k] !== undefined ? S.ident[k] : DEF.ident[k];
    if(document.activeElement !== e && e.textContent !== v){ e.textContent = v; }
  });
  refreshUI(); rollAtkLabels(); updEmb(); updFs(); updFxRows();
  if(wasAw && !awakened){ stopAwakeMusic(); }
  stSchedule();
};

/* Emblema do bando (3 ícones no cabeçalho): o escolhido brilha, os outros ficam apagados.
   Clicar de novo no escolhido tira a escolha. Fica salvo em S.ident.emblema. */
var EMBLEMAS = ["chapeu", "banana", "bode"];
function updEmb(){
  var box = document.getElementById("emb"); if(!box){ return; }
  var v = EMBLEMAS.indexOf(S.ident.emblema) > -1 ? S.ident.emblema : "";
  box.classList.toggle("has", !!v);
  box.querySelectorAll(".em").forEach(function(b){
    var on = b.getAttribute("data-e") === v;
    b.setAttribute("aria-checked", on ? "true" : "false");
    b.tabIndex = (v ? on : b === box.querySelector(".em")) ? 0 : -1;   // um só ponto de Tab no grupo
  });
}
(function(){
  var box = document.getElementById("emb"); if(!box){ return; }
  var bs = Array.prototype.slice.call(box.querySelectorAll(".em"));
  bs.forEach(function(b, i){
    b.addEventListener("click", function(){
      var e = b.getAttribute("data-e");
      S.ident.emblema = S.ident.emblema === e ? "" : e;
      updEmb(); save(); stSchedule();
    });
    b.addEventListener("keydown", function(ev){   // setas andam entre os ícones, como num grupo de opções
      var d = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0;
      if(!d){ return; }
      ev.preventDefault(); bs[(i + d + bs.length) % bs.length].focus();
    });
  });
  updEmb();
})();

document.querySelectorAll(".ed-id").forEach(function(e){
  var k = e.getAttribute("data-k");
  e.textContent = S.ident[k] !== undefined ? S.ident[k] : DEF.ident[k];
  makeEditable(e, e.getAttribute("data-ph"), function(v){ S.ident[k] = v; if(k === "funcao"){ updPoints(); } if(k === "akuma"){ updFs(); } if(k === "nome"){ updFxRows(); } save(); stSchedule(); });
});
/* Freestyle: dano e Estamina só existem para quem tem Akuma no Mi */
function temFruta(){ return !!(S.ident.akuma || "").trim(); }
function updFs(){
  var a = document.getElementById("fsdm"), b = document.getElementById("fsno");
  if(a){ a.hidden = !temFruta(); } if(b){ b.hidden = temFruta(); }
}
updFs();

function buildLogo(){
  var g = document.getElementById("logo-letters"), W = 74, P = 80, out = "";
  [["WANTED", 190], ["WARRIORS", 720]].forEach(function(w){
    w[0].split("").forEach(function(ch, i){
      var cx = w[1] + W / 2 + i * P;
      out += '<text x="' + cx + '" y="245" text-anchor="middle" textLength="' + W + '" lengthAdjust="spacingAndGlyphs" transform="translate(0 245) scale(1 1.3) translate(0 -245)">' + ch + '</text>';
      if("NEDRBPH".indexOf(ch) > -1){ out += '<ellipse class="bg" cx="' + (cx - W * 0.2) + '" cy="170" rx="3.5" ry="34"/>'; }
      else if("TI".indexOf(ch) > -1){ out += '<ellipse class="bg" cx="' + cx + '" cy="165" rx="3.5" ry="36"/>'; }
    });
  });
  g.innerHTML = out;
}
buildLogo();
buildPoints();
renderAll();
addArrows();
addSwitches();
show();

/* ---- Importar ficha de texto ----
   O jogador cola a ficha no formato do modelo ("Nome: ...", "Força: 3", "Combate Corporal CC: 5 + 3 = 8",
   "Aptidões" seguido de uma por linha) e os campos reconhecidos são preenchidos.
   O que não vier no texto (ou vier em branco) continua como estava. Dá para desfazer. */
function impNorm(s){
  return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
var IMP_KEYS = {
  "nome":"i:nome", "idade":"i:idade", "funcao de bordo":"i:funcao", "funcao":"i:funcao", "funcoes de bordo":"i:funcao",
  "doutrina":"i:doutrina", "doutrinas":"i:doutrina", "akuma":"i:akuma", "akuma no mi":"i:akuma", "fruta":"i:akuma",
  "tripulacao":"i:tripulacao", "bando":"i:tripulacao", "local de nascimento":"i:natal", "nascimento":"i:natal",
  "naturalidade":"i:natal", "nivel":"i:nivel", "level":"i:nivel",
  "classe":"classe", "classes":"classe", "deslocamento":"skip", "desl":"skip",
  "h p":"hp", "hp":"hp", "vida":"hp", "estamina":"est", "est":"est",
  "forca":"a:fo", "for":"a:fo", "destreza":"a:des", "des":"a:des", "dex":"a:des", "agilidade":"a:agi", "agi":"a:agi",
  "energia":"a:eng", "eng":"a:eng", "vigor":"a:vig", "vig":"a:vig", "inteligencia":"a:int", "int":"a:int",
  "combate corporal cc":"d:cc", "combate corporal":"d:cc", "cc":"d:cc",
  "combate a distancia cd":"d:cd", "combate a distancia":"d:cd", "cd":"d:cd",
  "esquiva esqv":"d:esqv", "esquiva":"d:esqv", "esqv":"d:esqv",
  "freestyle":"d:fs", "tecnica":"d:tc",
  "aptidoes":"apt", "aptidao":"apt"
};
function impNum(v){ var m = /-?\d+/.exec(String(v).replace(/\([^)]*\)/g, "").replace("−", "-")); return m ? parseInt(m[0], 10) : null; }
/* "5 + 3 = 8" → 8; "5 + 3" → 8; "8" → 8 */
function impTotal(v){
  v = String(v).replace(/\([^)]*\)/g, "").replace(/−/g, "-");
  var eq = /=\s*(-?\d+)/.exec(v); if(eq){ return parseInt(eq[1], 10); }
  var ns = v.split("=")[0].match(/[+-]?\s*\d+/g); if(!ns){ return null; }
  if(ns.length === 1 && /[+=]/.test(v)){ return null; }   // modelo não preenchido: "4 +  ="
  return ns.reduce(function(t, x){ return t + parseInt(x.replace(/\s/g, ""), 10); }, 0);
}
function impParse(txt){
  var p = {ident:{}, attr:{}, dado:{}, apt:null, classe:null, hp:null, est:null, n:0}, inApt = false;
  String(txt || "").split(/\r?\n/).forEach(function(raw){
    var line = raw.replace(/[*_`#>]+/g, "").replace(/^\s*[-•·]\s*/, "").trim();
    if(!line){ return; }
    var m = /^([^:]+?)\s*:\s*(.*)$/.exec(line), key = impNorm(m ? m[1] : line), val = m ? m[2].trim() : "";
    var f = IMP_KEYS[key];
    if(!f){
      if(inApt){ p.apt.push(line); }
      return;
    }
    inApt = false;
    if(f === "apt"){ inApt = true; p.apt = p.apt || []; if(val){ val.split(/[,;]/).forEach(function(x){ if(x.trim()){ p.apt.push(x.trim()); } }); } return; }
    if(f === "skip" || !val){ return; }
    var t = f.split(":");
    if(t[0] === "i"){
      if(t[1] === "akuma" && /^(nao|nenhuma?|sem|n a|x|0)$/.test(impNorm(val) || "x")){ val = ""; }
      p.ident[t[1]] = val; p.n++;
    } else if(t[0] === "a"){ var a = impNum(val); if(a !== null){ p.attr[t[1]] = Math.max(0, a); p.n++; } }
    else if(t[0] === "d"){ var d = impTotal(val); if(d !== null){ p.dado[t[1]] = d; p.n++; } }
    else if(f === "classe"){ p.classe = val; p.n++; }
    else if(f === "hp" || f === "est"){ var h = impNum(val); if(h !== null && h > 0){ p[f] = h; p.n++; } }
  });
  if(p.apt){ p.n++; }
  return p;
}
/* Aptidão de uma linha: "Espadachim x2", "2x Espadachim", "Espadachim (2)", "Duro de Matar: descrição" */
function impApt(line){
  var head = line.split(":")[0], hn = " " + impNorm(head) + " ";
  var a = APTS.filter(function(x){ return hn.indexOf(" " + impNorm(x.n) + " ") > -1; })[0];
  if(!a){ return null; }
  var c = /(\d+)/.exec(head.replace(a.n, "")), n = c ? parseInt(c[1], 10) : 1;
  return {a:a, n:Math.max(1, Math.min(20, n))};
}
function impApply(p){
  var prev = JSON.parse(JSON.stringify(snap())), sv = JSON.parse(JSON.stringify(prev)), s = sv.S;
  var feito = [], avisos = [];
  Object.keys(p.ident).forEach(function(k){ s.ident[k] = p.ident[k]; });
  if(Object.keys(p.ident).length){ feito.push("identificação"); }
  /* Classes: só as do sistema (até 2); traz as habilidades de cada uma */
  if(p.classe !== null){
    var ach = [], nao = [];
    p.classe.split(/\s*(?:[\/,;+&]|\be\b)\s*/i).forEach(function(x){
      if(!x.trim()){ return; }
      var c = CLASSES.filter(function(o){ return impNorm(o.n) === impNorm(x); })[0];
      if(c){ if(ach.indexOf(c.n) < 0){ ach.push(c.n); } } else { nao.push(x.trim()); }
    });
    if(ach.length > MAX_CLASSES){ avisos.push("Só cabem " + MAX_CLASSES + " classes: ficaram " + ach.slice(0, MAX_CLASSES).join(" e ") + "."); ach = ach.slice(0, MAX_CLASSES); }
    if(nao.length){ avisos.push("Classe não reconhecida: " + nao.join(", ") + " (as classes são " + CLASSES.map(function(c){ return c.n; }).join(", ") + ")."); }
    if(ach.length){
      SECS.forEach(function(k){
        s[k] = s[k].filter(function(x){ if(x.cls && ach.indexOf(x.cls) < 0){ delete sv.uses[x.id]; return false; } return true; });
      });
      ach.forEach(function(n){
        if((s.classes || []).indexOf(n) > -1){ return; }
        classObj(n).items.forEach(function(a){ s[a[0]].push(classItem(a, sv.nid++, n)); });
      });
      s.classes = ach; s.ident.classe = ach.join(" / ");
      if(ach.indexOf("Infantaria") < 0){ s.poly = ""; }
      feito.push("classe");
    }
  }
  var nAt = Object.keys(p.attr).length;
  Object.keys(p.attr).forEach(function(k){ sv.BASE[k] = p.attr[k]; });
  if(nAt){ feito.push(nAt + (nAt === 1 ? " atributo" : " atributos")); }
  /* Aptidões: a lista do texto substitui as compradas (as grátis da classe não contam como compra) */
  if(p.apt){
    var paid = {}, desc = [];
    p.apt.forEach(function(l){
      var r = impApt(l);
      if(r){ paid[r.a.n] = (paid[r.a.n] || 0) + r.n; } else { desc.push(l); }
    });
    s.apt = {};
    APTS.forEach(function(a){
      var free = 0;
      (s.classes || []).forEach(function(c){ var o = classObj(c); if(o && o.free[a.n]){ free += o.free[a.n]; } });
      if(s.poly === a.n){ free++; }
      var v = Math.max(0, (paid[a.n] || 0) - free);
      if(a.max){ v = Math.min(v, a.max); }
      s.apt[a.n] = v;
    });
    var nAp = Object.keys(paid).length;
    feito.push(nAp + (nAp === 1 ? " aptidão" : " aptidões"));
    if(desc.length){ avisos.push("Aptidões não reconhecidas (ficaram de fora): " + desc.join("; ") + "."); }
  }
  /* Dados de combate: o total do texto vira o bônus que falta (total − base − atributo − aptidões como Boxe) */
  var B = sv.BASE, W = sv.SW || {}, AB = window.WW_REGRAS ? window.WW_REGRAS.aptBonus(s) : {}, base = {
    cc: 5 + (W.cc ? B.des : B.fo), cd: 5 + (W.cd ? B.fo : B.des), esqv: 5 + B.agi,
    fs: 4 + (W.fs ? B.des : B.fo), tc: 2 + (W.tc ? B.fo : B.des)
  };
  var nDa = 0;
  Object.keys(p.dado).forEach(function(k){ sv.BONUS[k] = p.dado[k] - base[k] - (AB[k] || 0); nDa++; });
  if(nDa){ feito.push("dados de combate"); }
  sv.calc2 = true;
  /* Vida e Estamina: o número do texto, ou Vigor × 20 (+50 com Parrudo) e Energia × 5; começam cheias */
  if(p.hp !== null || p.attr.vig !== undefined){ sv.hpm = p.hp !== null ? p.hp : (window.WW_REGRAS ? window.WW_REGRAS.hpMax(B.vig, s) : B.vig * 20); sv.hp = sv.hpm; feito.push("Vida"); }
  if(p.est !== null || p.attr.eng !== undefined){ sv.estm = p.est !== null ? p.est : B.eng * 5; sv.est = sv.estm; feito.push("Estamina"); }
  CLOUD.apply(sv);
  /* o H.P/Estamina do texto (ex.: Parrudo) vale mesmo se for diferente de Vigor × 20 */
  if(p.hp !== null){ hp.max = p.hp; hp.value = p.hp; }
  if(p.est !== null){ est.max = p.est; est.value = p.est; }
  show();
  return {prev:prev, feito:feito, avisos:avisos};
}
(function(){
  var btn = $id("imp-btn"), pn = $id("imp-panel"), tx = $id("imp-txt"), go = $id("imp-go"), un = $id("imp-undo"), st = $id("imp-st");
  if(!btn || !pn){ return; }
  var prev = null;
  function say(t, c){ st.textContent = t; st.className = "st" + (c ? " " + c : ""); }
  btn.addEventListener("click", function(){
    pn.hidden = !pn.hidden; btn.setAttribute("aria-expanded", String(!pn.hidden));
    if(!pn.hidden){ tx.focus(); }
  });
  go.addEventListener("click", function(){
    var p = impParse(tx.value);
    if(!p.n){ say("Não encontrei nenhum campo da ficha no texto. Use o modelo: uma informação por linha, como “Força: 3”.", "err"); return; }
    var r;
    try { r = impApply(p); } catch(e){ say("Não foi possível importar: " + e.message, "err"); return; }
    prev = r.prev; un.hidden = false;
    var left = CLOUD.npc ? null : POINTS - spentParts(S.classes).total;
    say("Importado ✓ " + r.feito.join(", ") + "." + (r.avisos.length ? " " + r.avisos.join(" ") : "") +
        (left !== null && left < 0 ? " Atenção: a ficha passou " + (-left) + " pontos do limite de " + POINTS + "." : ""),
        r.avisos.length ? "" : "ok");
  });
  un.addEventListener("click", function(){
    if(!prev){ return; }
    CLOUD.apply(prev); show(); prev = null; un.hidden = true;
    say("Importação desfeita: a ficha voltou a ser como era antes.", "ok");
  });
})();
