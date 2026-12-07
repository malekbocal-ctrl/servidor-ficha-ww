/* Cria o cliente do Supabase, usado por index.html, ficha.html e combate.html. */
(function(){
  var c = window.WW_CONFIG;
  if(!c || !c.SUPABASE_URL || c.SUPABASE_URL.indexOf("COLE_AQUI") === 0 || !c.SUPABASE_ANON_KEY || c.SUPABASE_ANON_KEY.indexOf("COLE_AQUI") === 0){
    window.WW_MISSING = true; return;
  }
  if(!window.supabase){ window.WW_MISSING = true; window.WW_NOLIB = true; return; }
  window.sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
})();

/* Bot do Discord: o site pede e a função discord-bot (no Supabase) envia.
   O token do bot fica só no Supabase; nada de webhook no navegador. */
(function(){
  var sb = window.sb, c = window.WW_CONFIG;
  if(!sb){ return; }
  var URL_BOT = c.SUPABASE_URL.replace(/\/$/, "") + "/functions/v1/discord-bot", cfgP = null;
  window.WW_DISCORD = {
    /* canais escolhidos pelo mestre: {canal_combate, canal_rolagens, canal_status} ou null */
    canais: function(force){
      if(!cfgP || force){
        cfgP = sb.from("discord_config").select("canal_combate,canal_rolagens,canal_status").eq("id", 1).maybeSingle()
          .then(function(r){ return r.error ? null : (r.data || null); }, function(){ return null; });
      }
      return cfgP;
    },
    /* link do canal (https://discord.com/channels/servidor/canal) ou ID → ID; "" se vazio; null se inválido */
    canalId: function(v){
      v = (v || "").trim();
      if(!v){ return ""; }
      var m = /discord(?:app)?\.com\/channels\/(?:\d+|@me)\/(\d{5,25})/i.exec(v);
      if(m){ return m[1]; }
      return /^\d{5,25}$/.test(v) ? v : null;
    },
    /* canal de status próprio da ficha (ou "" se ela usa o canal padrão) */
    canalFicha: function(id){
      return sb.from("discord_fichas").select("canal_status").eq("ficha_id", id).maybeSingle()
        .then(function(r){ return r.error || !r.data ? "" : (r.data.canal_status || ""); }, function(){ return ""; });
    },
    enviar: function(acao, dados, imagem){
      return sb.auth.getSession().then(function(r){
        var s = r.data.session;
        if(!s){ throw new Error("sessão expirada; entre de novo no site."); }
        var headers = {Authorization: "Bearer " + s.access_token, apikey: c.SUPABASE_ANON_KEY}, body;
        if(imagem){
          body = new FormData();
          body.append("acao", acao); body.append("dados", JSON.stringify(dados || {})); body.append("imagem", imagem, "tabuleiro.png");
        } else {
          headers["Content-Type"] = "application/json";
          var o = {acao: acao}; Object.keys(dados || {}).forEach(function(k){ o[k] = dados[k]; });
          body = JSON.stringify(o);
        }
        return fetch(URL_BOT, {method: "POST", headers: headers, body: body}).then(function(resp){
          return resp.json().catch(function(){ return {}; }).then(function(j){
            if(resp.ok && j.ok){ return j; }
            var m = j.erro || (resp.status === 404 ? "a função discord-bot ainda não foi criada no Supabase." : "erro " + resp.status + " no bot.");
            var e = new Error(m); e.status = resp.status; throw e;
          });
        }, function(){ throw new Error("sem conexão com o bot (internet ou bloqueador)."); });
      });
    }
  };
})();

/* Regras ligadas a classes e aptidões, usadas igual pela ficha e pelo combate. S = data.S da ficha. */
window.WW_REGRAS = {
  /* Black Leg (comprada ou escolhida na Doutrina Polivalente da Infantaria) */
  blackLeg: function(S){
    S = S || {};
    var cls = Array.isArray(S.classes) ? S.classes : [], apt = S.apt || {};
    return (parseInt(apt["Black Leg"], 10) || 0) > 0 || (S.poly === "Black Leg" && cls.indexOf("Infantaria") > -1);
  },
  parrudo: function(S){ return (parseInt(((S || {}).apt || {})["Parrudo"], 10) || 0) > 0; },
  /* Quantas vezes a aptidão foi obtida: comprada + a da Doutrina Polivalente (Infantaria) */
  aptN: function(S, n){
    S = S || {};
    var cls = Array.isArray(S.classes) ? S.classes : [];
    return Math.max(0, parseInt((S.apt || {})[n], 10) || 0) + (S.poly === n && cls.indexOf("Infantaria") > -1 ? 1 : 0);
  },
  /* Bônus automáticos das aptidões nos dados de combate, por compra:
     Boxe: +3 CC e +1 ESQV · Atirador: +2 CD (até 4 compras) · Black Leg: +2 CC (até 3 compras) */
  aptBonus: function(S){
    var bx = this.aptN(S, "Boxe"), at = Math.min(4, this.aptN(S, "Atirador")), bl = Math.min(3, this.aptN(S, "Black Leg"));
    return {cc: bx * 3 + bl * 2, cd: at * 2, esqv: bx, fs: 0, tc: 0};
  },
  /* Vida máxima: Vigor × 20, +50 com Parrudo */
  hpMax: function(vig, S){ return Math.max(0, (vig || 0) * 20 + (this.parrudo(S) ? 50 : 0)); },
  /* Vantagem no teste de ataque: quantos d20 rolar (fica o maior). Sem teto: cada vantagem soma mais um d20.
     Classe: Combatente (Artes marciais vantajosas) e Infantaria (Doutrina armada vantajosa) em todo ataque;
     Imprudente (Freestyle vantajoso) no Freestyle. Cada classe conta como uma vantagem (Combatente + Infantaria = vantagem tripla).
     Cada condição "Vantagem…" na peça (ex.: Incentivar) soma mais uma. t: "CC", "CD", "FS" ou "TC".
     Cada condição "Desvantagem…" anula uma vantagem; se sobrar desvantagem, rola um d20 a mais
     por desvantagem que sobrou e fica o MENOR. dados = quantos d20; menor = true quando fica o menor. */
  vantagem: function(S, t, conds){
    S = S || {};
    var cls = Array.isArray(S.classes) ? S.classes : [], fontes = [];
    if(cls.indexOf("Combatente") > -1){ fontes.push("Artes marciais vantajosas"); }
    if(cls.indexOf("Infantaria") > -1){ fontes.push("Doutrina armada vantajosa"); }
    if(t === "FS" && cls.indexOf("Imprudente") > -1){ fontes.push("Freestyle vantajoso"); }
    var contra = [];
    (Array.isArray(conds) ? conds : []).forEach(function(c){
      var n = String((c && c.n) || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
      if(n.indexOf("vantagem") === 0){ fontes.push(c.n); }
      else if(n.indexOf("desvantagem") === 0){ contra.push(c.n); }
    });
    var liq = fontes.length - contra.length;
    return {dados: 1 + Math.abs(liq), menor: liq < 0, fontes: fontes, contra: contra};
  },
  /* Nome pelo número de d20: 2 = Vantagem, 3 = tripla, 4 = quádrupla… (menor: Desvantagem…) */
  vantagemNome: function(dados, menor){
    var b = menor ? "Desvantagem" : "Vantagem";
    return dados === 2 ? b : dados === 3 ? b + " tripla" : dados === 4 ? b + " quádrupla" : dados === 5 ? b + " quíntupla" : b + " (" + dados + "d20)";
  },
  /* Linha que explica a rolagem ("" quando não há vantagem nem desvantagem) */
  vantagemTxt: function(vt){
    if(!vt || (!vt.fontes.length && !(vt.contra || []).length)){ return ""; }
    var c = vt.contra || [], partes = (vt.fontes.length ? vt.fontes.join(", ") : "") + (c.length ? (vt.fontes.length ? " − " : "") + c.join(", ") : "");
    if(vt.dados <= 1){ return "Vantagem e desvantagem se anulam: " + partes; }
    return this.vantagemNome(vt.dados, vt.menor) + ": " + partes;
  },
  /* Rola o d20 com vantagem (fica o maior) ou desvantagem (menor = true: fica o menor) */
  d20: function(dados, die, menor){
    var rolls = [];
    for(var i = 0; i < Math.max(1, dados || 1); i++){ rolls.push(die(20)); }
    return {r: (menor ? Math.min : Math.max).apply(null, rolls), rolls: rolls};
  },
  /* Iniciativa dominante (Maestro): na 1ª rodada, quem tem a maior iniciativa ganha +1 ação padrão.
     chave = "início|rodada|ficha da vez"; parts = peças do combate (com ini). Empate na maior também vale. */
  dominante: function(chave, S, parts){
    if(!chave || !S || !Array.isArray(parts)){ return false; }
    var pp = String(chave).split("|"), vez = pp[pp.length - 1];
    if(parseInt(pp[pp.length - 2], 10) !== 1){ return false; }
    if(!(Array.isArray(S.classes) && S.classes.indexOf("Maestro") > -1)){ return false; }
    var eu = parts.filter(function(p){ return p && String(p.id) === vez; })[0], mi = eu ? parseInt(eu.ini, 10) : NaN;
    if(isNaN(mi)){ return false; }
    // tem de ser o primeiro da ordem de iniciativa do combate (mesma ordem do tabuleiro:
    // maior iniciativa primeiro; no empate, quem entrou antes no combate)
    var o = parts.map(function(p, i){ var x = parseInt(p && p.ini, 10); return {p: p, i: i, v: isNaN(x) ? -Infinity : x}; })
      .sort(function(a, b){ return (b.v - a.v) || (a.i - b.i); });
    return !!o.length && !!o[0].p && String(o[0].p.id) === vez;
  },
  /* Deslocamento em metros: 5 + AGI, +4 m com Black Leg, −5 m com Parrudo (nunca abaixo de 0) */
  desl: function(agi, S){ return Math.max(0, 5 + Math.max(0, agi || 0) + (this.blackLeg(S) ? 4 : 0) - (this.parrudo(S) ? 5 : 0)); },
  /* Imprudente (Movimento duplo): começa com 2 ações de movimento por turno.
     Aplica uma vez (marca act.impMov); depois o valor pode ser mudado à mão. Sem a classe, desfaz.
     Devolve true se mudou algo. */
  imprudente: function(S){
    if(!S){ return false; }
    var cls = Array.isArray(S.classes) ? S.classes : [], tem = cls.indexOf("Imprudente") > -1;
    var a = S.act = (S.act && typeof S.act === "object" && !Array.isArray(S.act)) ? S.act : {};
    var mx = parseInt(a.movMax, 10); mx = isNaN(mx) ? 1 : mx;
    if(tem && !a.impMov){ a.movMax = Math.max(2, mx); a.impMov = true; return true; }
    if(!tem && a.impMov){ a.movMax = Math.max(1, mx - 1); delete a.impMov; return true; }
    return false;
  }
};

/* Turno do combate: quando chega a vez de uma ficha, as ações dela (padrão e movimento) voltam a zero.
   S.act.turnoRef guarda qual turno já foi zerado, para zerar uma vez só por turno. */
window.WW_TURNO = {
  /* "início do combate|rodada|ficha da vez", ou null sem combate/turno */
  chave: function(ativo, iniciado, rodada, vez){
    return ativo && iniciado && vez ? iniciado + "|" + (parseInt(rodada, 10) || 1) + "|" + vez : null;
  },
  /* zera as ações em S.act se ainda não foi zerado neste turno; devolve true se mudou */
  zerar: function(act, chave, S, parts){
    if(!act || !chave || act.turnoRef === chave){ return false; }
    /* padBonus / movBonus: ações extras ganhas antes da vez (técnica "+1 ação", Ação de movimento cedida):
       entram agora, como uso negativo. Iniciativa dominante (Maestro): +1 ação padrão na 1ª rodada. */
    var b = Math.max(0, Math.min(9, parseInt(act.padBonus, 10) || 0)), mb = Math.max(0, Math.min(9, parseInt(act.movBonus, 10) || 0));
    if(window.WW_REGRAS && window.WW_REGRAS.dominante(chave, S, parts)){ b++; }
    act.padUsed = -b; act.movUsed = -mb; act.turnoRef = chave; delete act.padBonus; delete act.movBonus;
    return true;
  }
};

/* Efeitos especiais de técnicas, presos a UMA ficha e ao NOME da técnica (escritos aqui no código; o jogador não escolhe).
   ficha: palavra que precisa estar no nome do personagem; tec: nome da técnica.
   Maiúsculas, acentos e pontuação não importam. Renomear a ficha ou a técnica desliga o efeito.
   Efeitos (fx.t):
     acao      → o alvo ganha +1 ação padrão (no próximo turno dele, ou na hora se já for a vez dele)
     acerto    → o alvo ganha +n no acerto por d turnos (vira uma condição na peça dele)
     cobertura → quem usa faz um ataque no mesmo alvo, fora do turno e sem gastar ação */
window.WW_TEC_FX = (function(){
  var LISTA = [
    {ficha: "jyn", tec: "Blitzkrieg",   fx: {t: "acao"}},
    {ficha: "jyn", tec: "Pinch Attack", fx: {t: "cobertura"}},
    {ficha: "jyn", tec: "Ponto Fraco",  fx: {t: "acerto", n: 8, d: 1}}
  ];
  function norm(s){ return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  return {
    /* efeito da técnica "tec" na ficha do personagem "nome", ou null */
    de: function(nome, tec){
      var pal = norm(nome).split(" "), t = norm(tec);
      for(var i = 0; i < LISTA.length; i++){
        if(norm(LISTA[i].tec) === t && pal.indexOf(norm(LISTA[i].ficha)) > -1){ return LISTA[i].fx; }
      }
      return null;
    },
    texto: function(fx){
      return !fx ? "" : fx.t === "acao" ? "alvo ganha +1 ação padrão" : fx.t === "cobertura" ? "ataque de cobertura (fora do turno, sem gastar ação)"
        : "alvo ganha +" + fx.n + " no acerto por " + fx.d + (fx.d === 1 ? " turno" : " turnos");
    }
  };
})();

/* Estado de saúde sem números (o que os jogadores veem de um NPC no combate) */
window.WW_SAUDE = function(hp, hpm){
  hp = parseInt(hp, 10); hpm = parseInt(hpm, 10);
  if(isNaN(hp)){ return "?"; }
  if(hp <= 0){ return "caído"; }
  if(isNaN(hpm) || hpm <= 0){ return "de pé"; }
  var r = hp / hpm;
  return r >= 1 ? "ileso" : r > 0.5 ? "ferido" : r > 0.25 ? "muito ferido" : "quase caindo";
};

/* Juntar mudanças: base = como a ficha estava, local = o que mudou aqui, remoto = o que está no banco agora.
   Campo a campo: o que só mudou de um lado entra; se os dois lados mudaram o mesmo campo, vale o local.
   Objetos são juntados por chave; listas (ataques, técnicas…) contam como um campo só. */
window.WW_MERGE = (function(){
  function isObj(v){ return v !== null && typeof v === "object" && !Array.isArray(v); }
  function eq(a, b){
    if(a === b){ return true; }
    if(a === null || b === null || typeof a !== "object" || typeof b !== "object"){
      // "45" e 45 são o mesmo valor (a ficha guarda texto; o combate, número)
      return (typeof a === "number" || typeof a === "string") && (typeof b === "number" || typeof b === "string") && a !== "" && b !== "" && String(a) === String(b);
    }
    if(Array.isArray(a) !== Array.isArray(b)){ return false; }
    if(Array.isArray(a)){
      if(a.length !== b.length){ return false; }
      for(var i = 0; i < a.length; i++){ if(!eq(a[i], b[i])){ return false; } }
      return true;
    }
    var ka = Object.keys(a).filter(function(k){ return a[k] !== undefined; }), kb = Object.keys(b).filter(function(k){ return b[k] !== undefined; });
    if(ka.length !== kb.length){ return false; }
    return ka.every(function(k){ return Object.prototype.hasOwnProperty.call(b, k) && eq(a[k], b[k]); });
  }
  function clone(v){ return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function merge(base, local, remote){
    if(eq(local, base)){ return clone(remote); }
    if(eq(remote, base) || eq(remote, local)){ return clone(local); }
    if(isObj(base) && isObj(local) && isObj(remote)){
      var out = {}, keys = {};
      [base, local, remote].forEach(function(o){ Object.keys(o).forEach(function(k){ keys[k] = true; }); });
      Object.keys(keys).forEach(function(k){
        var v = merge(base[k], local[k], remote[k]);
        if(v !== undefined){ out[k] = v; }
      });
      return out;
    }
    return clone(local);
  }
  return {merge: merge, eq: eq, clone: clone};
})();

/* Gravar numa ficha sem apagar o que outra pessoa salvou no meio-tempo.
   Lê a ficha, aplica a mudança e grava só se ninguém gravou depois da leitura
   (confere o updated_at). Se alguém gravou, lê de novo e repete. A função "mudar" pode:
   devolver false (não grava nada) ou lançar um erro (cancela). */
window.WW_FICHA = {
  patch: function(id, mudar, tent){
    var sb = window.sb; tent = tent || 0;
    return sb.from("fichas").select("data,updated_at").eq("id", id).maybeSingle().then(function(r){
      if(r.error){ throw r.error; }
      if(!r.data){ throw new Error("ficha não encontrada ou sem permissão."); }
      var d = r.data.data || {}, res = mudar(d);
      if(res === false){ return {data: d, updated_at: r.data.updated_at, gravou: false}; }
      return sb.from("fichas").update({data: d}).eq("id", id).eq("updated_at", r.data.updated_at).select("updated_at").then(function(u){
        if(u.error){ throw u.error; }
        if(!u.data || !u.data.length){
          if(tent >= 4){ throw new Error("a ficha mudou várias vezes seguidas; tente de novo."); }
          return window.WW_FICHA.patch(id, mudar, tent + 1);
        }
        return {data: d, updated_at: u.data[0].updated_at, gravou: true};
      });
    });
  }
};

/* Histórico do combate (tabela combate_log, criada pelo fase3.sql).
   Sem a tabela, fica quieto: o combate funciona como antes. */
window.WW_LOG = {
  off: false,
  semTabela: function(e){
    var m = (e && (e.message || e.details)) || "";
    return (e && (e.code === "42P01" || e.code === "PGRST205")) || /combate_log/.test(m) && /(does not exist|not find|schema cache)/i.test(m);
  },
  /* tipo: ataque | dano | vida | est | turno | condicao | sistema; estado: null | "pendente" | "aplicado" */
  add: function(inicio, tipo, texto, dados, estado){
    var L = window.WW_LOG;
    if(L.off || !window.sb){ return Promise.resolve(null); }
    var row = {combate_inicio: inicio || null, tipo: tipo, texto: String(texto || "").slice(0, 1000), dados: dados || {}};
    if(estado){ row.estado = estado; }
    return window.sb.from("combate_log").insert(row).select("id").single().then(function(r){
      if(r.error){ if(L.semTabela(r.error)){ L.off = true; return null; } throw r.error; }
      return r.data;
    });
  }
};

/* Aviso de combate: quando o mestre inicia um combate, aparece um pop-up
   em qualquer página do site (menos na própria página do combate). */
(function(){
  var sb = window.sb;
  if(!sb || /combate(\.html)?$/i.test(location.pathname)){ return; }
  var SEEN = "wanted-warriors-combate-visto", shown = "", box = null, started = false, pollT = null;
  function seen(){ try { return localStorage.getItem(SEEN) || ""; } catch(e){ return ""; } }
  function markSeen(v){ try { localStorage.setItem(SEEN, v); } catch(e){} }

  function style(){
    if(document.getElementById("ww-cb-style")){ return; }
    var s = document.createElement("style"); s.id = "ww-cb-style";
    s.textContent =
      ".ww-cb{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.55)}" +
      ".ww-cb-box{width:min(440px,100%);background:var(--panel,#152636);color:var(--ink,#e6edf2);border:2px solid var(--gold,#d9a846);padding:22px 22px 18px;box-shadow:0 10px 40px rgba(0,0,0,.5);text-align:center;font-family:'Alegreya Sans',system-ui,sans-serif}" +
      ".ww-cb-box h2{font-family:'Pirata One',Georgia,serif;font-weight:400;font-size:1.9rem;line-height:1.1;margin:0 0 6px;color:var(--gold,#d9a846)}" +
      ".ww-cb-box p{margin:0 0 18px;color:var(--muted,#93a5b4)}" +
      ".ww-cb-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}" +
      ".ww-cb-go{font:inherit;font-weight:700;padding:8px 20px;background:var(--gold,#d9a846);color:#14283b;border:2px solid var(--gold,#d9a846);text-decoration:none;cursor:pointer}" +
      ".ww-cb-go:hover{filter:brightness(1.1)}" +
      ".ww-cb-no{font:inherit;padding:8px 16px;background:none;color:var(--muted,#93a5b4);border:1px solid var(--line,#2c4256);cursor:pointer}" +
      ".ww-cb-no:hover{color:var(--ink,#e6edf2);border-color:var(--ink,#e6edf2)}" +
      ".ww-cb a:focus-visible,.ww-cb button:focus-visible{outline:2px solid var(--sea,#58b4d1);outline-offset:2px}";
    document.head.appendChild(s);
  }
  function close(){ if(box){ box.remove(); box = null; } document.removeEventListener("keydown", onKey); }
  function onKey(ev){ if(ev.key === "Escape"){ markSeen(shown); close(); } }
  function show(row){
    shown = row.iniciado_em; style(); close();
    box = document.createElement("div"); box.className = "ww-cb";
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "ww-cb-t");
    var d = document.createElement("div"); d.className = "ww-cb-box";
    var h = document.createElement("h2"); h.id = "ww-cb-t"; h.textContent = "⚔ Combate iniciado!";
    var p = document.createElement("p"); p.textContent = "O mestre começou um combate. Entre para ver o tabuleiro e a ordem de iniciativa.";
    var r = document.createElement("div"); r.className = "ww-cb-row";
    var go = document.createElement("a"); go.className = "ww-cb-go"; go.href = "combate.html"; go.textContent = "Ir para o combate";
    go.addEventListener("click", function(){ markSeen(shown); });
    var no = document.createElement("button"); no.type = "button"; no.className = "ww-cb-no"; no.textContent = "Agora não";
    no.addEventListener("click", function(){ markSeen(shown); close(); });
    r.appendChild(go); r.appendChild(no);
    d.appendChild(h); d.appendChild(p); d.appendChild(r); box.appendChild(d);
    document.body.appendChild(box);
    document.addEventListener("keydown", onKey);
    go.focus();
  }
  /* Botões "Ir para o combate" (atributo data-ww-combate): só aparecem com combate ativo */
  function links(on){
    document.querySelectorAll("[data-ww-combate]").forEach(function(a){ a.hidden = !on; });
  }
  var lastVez = "";
  function vez(row){   // avisa a ficha aberta (sheet.js) de quem é a vez
    var e = row && row.estado, k = e ? window.WW_TURNO.chave(row.ativo, row.iniciado_em, e.round, e.turn) : null;
    if(!k || k === lastVez){ return; }
    lastVez = k;
    try { window.dispatchEvent(new CustomEvent("ww-turno", {detail: {ficha: String(e.turn), chave: k}})); } catch(x){}
  }
  function check(row){
    // última linha do combate, para a ficha somar bônus de condições (ex.: Ponto Fraco +8 no acerto)
    window.WW_COMBATE = row || null;
    try { window.dispatchEvent(new CustomEvent("ww-combate")); } catch(x){}
    if(!row){ links(false); return; }
    if(row.estado !== undefined){ vez(row); }
    links(!!row.ativo);
    if(!row.ativo){ if(box){ close(); } return; }   // combate encerrado: some o aviso
    if(!row.iniciado_em || row.iniciado_em === seen() || row.iniciado_em === shown){ return; }
    show(row);
  }
  function fetchRow(){
    sb.from("combate").select("ativo,iniciado_em,estado").eq("id", 1).maybeSingle().then(function(r){
      if(!r.error){ check(r.data); }   // sem a tabela (combate.sql não rodado): fica quieto
    });
  }
  function start(){
    if(started){ return; } started = true;
    fetchRow();
    try {
      sb.channel("combate-aviso").on("postgres_changes", {event: "UPDATE", schema: "public", table: "combate"}, function(p){
        check(p.new);
      }).subscribe();
    } catch(e){}
    // reforço caso o tempo real não chegue (rede, aba em segundo plano, etc.)
    pollT = setInterval(fetchRow, 8000);
    document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible"){ fetchRow(); } });
    window.addEventListener("focus", fetchRow);
  }
  sb.auth.getSession().then(function(r){ if(r.data.session){ start(); } });
  sb.auth.onAuthStateChange(function(ev, s){ if(s){ setTimeout(start, 0); } });
})();
