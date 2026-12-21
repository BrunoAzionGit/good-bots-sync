// Interface no padrão do Azion Community Kit v1 (src/kit.mjs). Aqui fica só o que é deste app.
export const PAGE = /* html */ `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Good Bots Sync</title>
<link rel="stylesheet" href="/kit.css"><link rel="stylesheet" href="/app.css"><script src="/kit.js"></script><script src="/app.js" defer></script></head>
<body><div data-azc-header></div>
<main class="azc-main" id="main">
<section class="hero"><h1>Good Bots Sync</h1><p class="azc-description" data-t="hero">Busca os IPs publicados dos bots do Google, da Meta e do TikTok e mantém uma Network List da sua conta em dia.</p></section>
<ol class="steps">
<li><h2 data-t="s1">Conecte sua conta</h2>
 <form id="f1" class="azc-card"><div class="azc-field"><label class="azc-label" for="tok" data-t="token">Personal token da Azion</label>
 <div class="inline"><input class="azc-input azc-mono" id="tok" type="password" autocomplete="off" spellcheck="false" required aria-describedby="tokh"><button class="azc-btn azc-btn--primary" id="con" data-t="connect">Conectar</button></div>
 <p class="azc-helper" id="tokh"><span data-t="tokenHelp">O token fica só na memória desta aba. Crie um em</span> <a href="https://console.azion.com/personal-tokens" target="_blank" rel="noopener">console.azion.com/personal-tokens</a>.</p></div>
 <div class="azc-row acct" id="acct" hidden></div><p class="azc-helper" id="v6" data-t="v6note" hidden></p></form></li>
<li class="late" hidden><h2 data-t="s2">Escolha os bots</h2><div class="azc-grid" id="bots"></div></li>
<li class="late" hidden><h2 data-t="s3">Escolha a Network List</h2>
 <div class="azc-card azc-form"><div class="azc-grid"><div class="azc-field"><label class="azc-label" for="list" data-t="target">Destino</label><select class="azc-select" id="list"></select></div>
 <div class="azc-field" id="nw"><label class="azc-label" for="name" data-t="newName">Nome da nova lista</label><input class="azc-input" id="name" value="Good Bots" maxlength="250"></div></div>
 <p class="azc-helper" data-t="listHelp">Itens que você cadastrou à mão são preservados. Itens de bots que você desmarcar saem da lista.</p>
 <div class="azc-row"><button type="button" id="plan" class="azc-btn azc-btn--primary" data-t="preview">Ver prévia</button></div></div></li>
<li id="s4" hidden><h2 id="rt"></h2><p class="azc-description" id="sum"></p>
 <div class="azc-grid nums" id="nums"></div>
 <div class="azc-table-wrap"><table class="azc-table"><thead><tr><th scope="col" data-t="source">Fonte</th><th scope="col" data-t="status">Situação</th><th scope="col" class="azc-num" data-t="published">Publicadas</th><th scope="col" class="azc-num">IPv4</th><th scope="col" class="azc-num">IPv6</th></tr></thead><tbody id="tb"></tbody></table></div>
 <div id="diff"></div><label class="azc-check" id="fw" hidden><input type="checkbox" id="force"> <span data-t="force">Aceitar a redução grande e remover os itens que a fonte não cobre mais</span></label>
 <p class="azc-helper" id="ver" hidden></p>
 <div class="azc-row"><button type="button" id="go" class="azc-btn azc-btn--primary" data-t="sync">Sincronizar</button></div></li>
</ol>
<div class="azc-form-alert" id="err" role="alert" hidden></div><p class="azc-sr-only" id="live" role="status"></p>
</main><div data-azc-footer></div></body></html>`;

export const APP_CSS = /* css */ `
.hero{display:flex;flex-direction:column;gap:var(--space-2);max-width:760px;padding:var(--space-6) 0 var(--space-8)}.hero h1{font-size:28px}.hero .azc-description{font-size:16px}
.steps{display:flex;flex-direction:column;gap:var(--space-8);margin:0 0 var(--space-6);padding:0;list-style:none;counter-reset:step}
.steps>li{position:relative;display:flex;flex-direction:column;gap:var(--space-3);padding-left:48px;counter-increment:step;scroll-margin-top:72px;min-width:0}
.steps>li::before{content:counter(step);position:absolute;left:0;top:0;display:grid;place-items:center;width:32px;height:32px;border:1px solid var(--brand-orange);border-radius:var(--radius-full);color:var(--brand-orange);font-size:14px;font-weight:500}
.steps h2{font-size:16px;line-height:32px}
.inline{display:flex;gap:var(--space-2)}.inline .azc-input{flex:1;min-width:0}.azc-helper a{text-decoration:underline}
.bot{display:flex;flex-direction:column;gap:var(--space-4);min-width:0;margin:0}.bot .azc-check{align-items:flex-start}.bot .azc-check input,#fw input{flex:none;margin-top:3px}#fw{align-items:flex-start}
.bot .all{padding-bottom:var(--space-3);border-bottom:1px solid var(--surface-border);font-size:16px;font-weight:500}
.bot small{display:block;margin-top:2px;font-size:13px;color:var(--text-secondary)}.bot .azc-tag{margin-top:var(--space-1)}
.nums{grid-template-columns:repeat(2,1fr)}@media(min-width:768px){.nums{grid-template-columns:repeat(4,1fr)}}.azc-metric{font-size:24px}
.azc-table .msg{display:block;margin-top:var(--space-1);min-width:240px;white-space:normal;color:var(--text-secondary);font-size:13px}
details{margin-bottom:var(--space-2);font-size:14px}summary{cursor:pointer;padding:var(--space-1) 0}details .azc-code{max-height:260px;margin-top:var(--space-2)}
.acct{margin-top:var(--space-4);padding-top:var(--space-4);border-top:1px solid var(--surface-border);font-size:14px}.acct+.azc-helper{margin-top:var(--space-2)}
.azc-user{display:none}.lang{height:32px;padding:0 var(--space-2);border:1px solid var(--header-border);border-radius:var(--radius-md);background:var(--header-bg);color:var(--header-text-strong);font-size:14px;cursor:pointer}
.azc-header__right{gap:var(--space-2);flex:none}
@media(max-width:640px){.steps>li{padding-left:0}.steps h2{padding-left:44px}.inline{flex-direction:column}.theme span{display:none}}@media(max-width:400px){.azc-header__left{gap:var(--space-1)}.azc-header__pipe{display:none}}
`;

export const APP_JS = String.raw`'use strict';
// auth: false porque este app usa o token do formulário, não a sessão do Community.
AzionCommunity.init({appName:'Good Bots Sync',auth:false});
const T={
 pt:{assumed:"presumida",noAccount:"não identificado",v6note:"Nesta conta, o sync cria e compila uma versão nova da lista. Ela só chega ao tráfego quando você publicar um Release com essa versão.",version:"Versão",release:"Publique um Release com essa versão para ela chegar ao tráfego.",synced6:"Versão nova da lista gravada. Falta publicar o Release.",hero:"Busca os IPs publicados dos bots do Google, da Meta e do TikTok e mantém uma Network List da sua conta em dia.",s1:"Conecte sua conta",s2:"Escolha os bots",s3:"Escolha a Network List",s4:"Revise e sincronize",done:"Resultado",token:"Personal token da Azion",connect:"Conectar",tokenHelp:"O token fica só na memória desta aba. Crie um em",target:"Destino",newList:"Criar nova lista",newName:"Nome da nova lista",listHelp:"Itens que você cadastrou à mão são preservados. Itens de bots que você desmarcar saem da lista.",preview:"Ver prévia",sync:"Sincronizar",source:"Fonte",status:"Situação",published:"Publicadas",force:"Aceitar a redução grande e remover os itens que a fonte não cobre mais",unofficial:"Sem lista oficial",ok:"Pronta",error:"Falhou",held:"Retida",created:"Lista criada",willCreate:"Nova lista",list:"Lista",upToDate:"Já está em dia.",items:"Itens na lista",in:"Entram",out:"Saem",manual:"Manuais preservados",seeIn:"Ver o que entra",seeOut:"Ver o que sai",more:"e mais",moreEnd:"",pick:"Selecione ao menos um bot",again:"Gere a prévia de novo",connecting:"Conectando",fetching:"Buscando IPs nas fontes",syncing:"Sincronizando",synced:"Lista sincronizada. A mudança chega ao tráfego em cerca de 2 minutos.",nothing:"Nada a mudar.",partial:"Há fonte com problema na tabela.",badReply:"Resposta inesperada do servidor",network:"Sem conexão com o servidor. Tente de novo.",dark:"Tema escuro",light:"Tema claro",language:"Idioma",skip:"Pular para o conteúdo"},
 en:{assumed:"assumed",noAccount:"not identified",v6note:"In this account, the sync creates and builds a new version of the list. It reaches traffic only when you publish a Release with that version.",version:"Version",release:"Publish a Release with this version for it to reach traffic.",synced6:"New list version saved. Publish the Release next.",hero:"Fetches the published IPs of Google, Meta and TikTok bots and keeps a Network List in your account up to date.",s1:"Connect your account",s2:"Choose the bots",s3:"Choose the Network List",s4:"Review and sync",done:"Result",token:"Azion personal token",connect:"Connect",tokenHelp:"The token stays only in this tab's memory. Create one at",target:"Target",newList:"Create a new list",newName:"New list name",listHelp:"Items you added by hand are kept. Items of bots you clear are removed from the list.",preview:"Preview",sync:"Sync",source:"Source",status:"Status",published:"Published",force:"Accept the large reduction and remove the items the source no longer covers",unofficial:"No official list",ok:"Ready",error:"Failed",held:"On hold",created:"List created",willCreate:"New list",list:"List",upToDate:"Already up to date.",items:"Items in the list",in:"Added",out:"Removed",manual:"Manual items kept",seeIn:"See what is added",seeOut:"See what is removed",more:"and",moreEnd:"more",pick:"Select at least one bot",again:"Run the preview again",connecting:"Connecting",fetching:"Fetching IPs from the sources",syncing:"Syncing",synced:"List synced. The change reaches traffic in about 2 minutes.",nothing:"Nothing to change.",partial:"A source in the table has a problem.",badReply:"Unexpected server response",network:"Could not reach the server. Try again.",dark:"Dark theme",light:"Light theme",language:"Language",skip:"Skip to content"},
 es:{assumed:"supuesta",noAccount:"no identificado",v6note:"En esta cuenta, la sincronización crea y compila una versión nueva de la lista. Solo llega al tráfico cuando usted publique un Release con esa versión.",version:"Versión",release:"Publique un Release con esta versión para que llegue al tráfico.",synced6:"Versión nueva de la lista guardada. Falta publicar el Release.",hero:"Busca las IPs publicadas de los bots de Google, Meta y TikTok y mantiene al día una Network List de su cuenta.",s1:"Conecte su cuenta",s2:"Elija los bots",s3:"Elija la Network List",s4:"Revise y sincronice",done:"Resultado",token:"Personal token de Azion",connect:"Conectar",tokenHelp:"El token queda solo en la memoria de esta pestaña. Cree uno en",target:"Destino",newList:"Crear una lista nueva",newName:"Nombre de la lista nueva",listHelp:"Los elementos que agregó a mano se conservan. Los de bots que desmarque salen de la lista.",preview:"Ver vista previa",sync:"Sincronizar",source:"Fuente",status:"Estado",published:"Publicados",force:"Aceptar la reducción grande y quitar los elementos que la fuente ya no cubre",unofficial:"Sin lista oficial",ok:"Correcta",error:"Falló",held:"Retenida",created:"Lista creada",willCreate:"Lista nueva",list:"Lista",upToDate:"Ya está al día.",items:"Elementos en la lista",in:"Entran",out:"Salen",manual:"Manuales conservados",seeIn:"Ver lo que entra",seeOut:"Ver lo que sale",more:"y",moreEnd:"más",pick:"Seleccione al menos un bot",again:"Genere la vista previa de nuevo",connecting:"Conectando",fetching:"Buscando IPs en las fuentes",syncing:"Sincronizando",synced:"Lista sincronizada. El cambio llega al tráfico en unos 2 minutos.",nothing:"Nada que cambiar.",partial:"Hay una fuente con problemas en la tabla.",badReply:"Respuesta inesperada del servidor",network:"Sin conexión con el servidor. Inténtelo de nuevo.",dark:"Tema oscuro",light:"Tema claro",language:"Idioma",skip:"Ir al contenido"}
};
const $=i=>document.getElementById(i),LOCALE={pt:'pt-BR',en:'en',es:'es'},LANG_KEY='good-bots.lang';
const saved=()=>{try{return localStorage.getItem(LANG_KEY)}catch{return null}};
let lang=[saved(),...(navigator.languages||[]).map(l=>l.slice(0,2))].find(l=>Object.hasOwn(T,l))||'pt';
const t=k=>T[lang][k],N=x=>x.toLocaleString(LOCALE[lang]);
// P: prévia que pode ser aplicada. V: o que está na tela, para redesenhar ao trocar de idioma.
let P=null,V=null,E=null,A=null,G=[],busy=false;
class Fail extends Error{constructor(x){super();this.text=x}}
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
// x: chave do dicionário, ou texto nos três idiomas vindo do servidor.
const say=x=>typeof x==='string'?t(x)||x:x[lang];
const fail=x=>{E=x||null;$('err').textContent=x?say(x):'';$('err').hidden=!x;if(x)$('err').scrollIntoView({block:'nearest'})};
const late=h=>document.querySelectorAll('.late').forEach(x=>x.hidden=h);
async function api(p,b,btn,wait){busy=true;fail();$('live').textContent=t(wait);const f=[...document.querySelectorAll('main button,main input,main select')].filter(x=>!x.disabled);f.forEach(x=>x.disabled=true);btn.classList.add('is-loading');
 try{let r;try{r=await fetch('/api/'+p,{method:'POST',headers:{'Content-Type':'application/json','X-Azion-Token':$('tok').value.trim()},body:JSON.stringify(b||{})})}catch{throw new Fail('network')}
  const j=await r.json().catch(()=>null);if(!r.ok||!j)throw new Fail(j?.error||Object.fromEntries(Object.keys(T).map(l=>[l,T[l].badReply+' ('+r.status+')'])));return j}
 finally{busy=false;$('live').textContent='';f.forEach(x=>x.disabled=false);btn.classList.remove('is-loading')}}
const guard=f=>e=>{e&&e.preventDefault();if(!busy)f().catch(x=>fail(x.text||x.message))};
function paintAcct(){$('acct').hidden=!A;$('v6').hidden=!A||A.version!=='v6';if(!A)return;
 $('acct').replaceChildren(el('span','API '+A.version+(A.detected?'':' ('+t('assumed')+')'),'azc-tag azc-tag--'+(A.detected?'success':'warning')),el('span','Client ID:'),el('strong',A.clientId||t('noAccount'),'azc-mono'),...(A.name?[el('span',A.name,'azc-description')]:[]))}
const dirty=()=>{P=V=null;$('s4').hidden=true;$('force').checked=false;fail()};
$('tok').oninput=()=>{A=null;paintAcct();late(true);dirty()};
function lists(ls){const n=el('option',t('newList'));n.value='';$('list').replaceChildren(n,...ls.map(l=>{const o=el('option',l.name+' (#'+l.id+')');o.value=l.id;return o}));$('nw').hidden=false}
$('f1').onsubmit=guard(async()=>{const d=await api('lists',null,$('con'),'connecting');dirty();A=d.account;lists(d.lists);G=d.groups;$('bots').replaceChildren(...G.map(group));paintText();late(false)});
function group(g){const f=el('div',null,'azc-card bot'),l=el('label',null,'azc-check all'),all=el('input'),subs=[];f.setAttribute('role','group');f.setAttribute('aria-label',g.name);all.type='checkbox';l.append(all,el('span',g.name));f.append(l);
 const paint=()=>{const n=subs.filter(s=>s.checked).length;all.checked=n>0;all.indeterminate=n>0&&n<subs.length};
 g.sources.forEach(s=>{const c=el('label',null,'azc-check'),i=el('input'),w=el('span'),nm=el('span'),nt=el('small');nm.dataset.s=nt.dataset.s=s.id;nt.dataset.k='note';i.type='checkbox';i.name='bot';i.value=s.id;i.checked=i.defaultChecked=s.on;i.oninput=()=>{paint();dirty()};w.append(nm,nt);if(!s.official){const u=el('span',null,'azc-tag azc-tag--warning');u.dataset.t='unofficial';w.append(u)}c.append(i,w);subs.push(i);f.append(c)});
 all.onchange=()=>{const on=!subs.some(s=>s.checked);subs.forEach(s=>s.checked=on&&s.defaultChecked);paint();dirty()};paint();return f}
$('list').onchange=()=>{$('nw').hidden=!!$('list').value;dirty()};$('name').oninput=dirty;
const body=()=>({bots:[...document.querySelectorAll('[name=bot]:checked')].map(x=>x.value),listId:$('list').value||null,listName:$('name').value,force:$('force').checked});
const S={ok:'success',error:'danger',held:'warning'};
function show(p,done){V=[p,done];const c=p.counts;$('rt').textContent=t(done?'done':'s4');
 $('sum').textContent=t(p.action!=='create'?'list':done?'created':'willCreate')+': '+p.list.name+(p.list.id?' (#'+p.list.id+')':'')+(p.action==='noop'?'. '+t('upToDate'):'');
 $('nums').replaceChildren(...[['items',c.after],['in',c.added],['out',c.removed],['manual',c.manual]].map(x=>{const d=el('div',null,'azc-card azc-card--compact');d.append(el('p',t(x[0]),'azc-description'),el('p',N(x[1]),'azc-metric'));return d}));
 $('tb').replaceChildren(...p.sources.map(s=>{const r=el('tr'),q=el('td');q.append(el('span',t(s.status),'azc-tag azc-tag--'+S[s.status]));if(s.message)q.append(el('span',s.message[lang],'msg'));r.append(el('td',s.name[lang]),q,el('td',N(s.published),'azc-num'),el('td',N(s.ipv4),'azc-num'),el('td',N(s.ipv6),'azc-num'));return r}));
 $('diff').replaceChildren(...[['seeIn',p.added,c.added],['seeOut',p.removed,c.removed]].filter(x=>x[2]).map(x=>{const d=el('details'),pre=el('pre',x[1].join('\n')+(x[2]>x[1].length?'\n… '+[t('more'),N(x[2]-x[1].length),t('moreEnd')].join(' '):''),'azc-code');pre.tabIndex=0;d.append(el('summary',t(x[0])+' ('+N(x[2])+')'),pre);return d}));
 $('fw').hidden=done||!($('force').checked||p.sources.some(s=>s.status==='held'));$('go').hidden=done||p.action==='noop';$('ver').hidden=!(done&&p.list.versionId);if(p.list.versionId)$('ver').textContent=t('version')+' '+p.list.versionId+' ('+p.list.versionState+'). '+t('release');$('s4').hidden=false}
const preview=async()=>{const b=body();if(!b.bots.length){dirty();throw new Fail('pick')}P=null;P=await api('plan',b,$('plan'),'fetching');show(P);$('s4').scrollIntoView({block:'start'})};
$('plan').onclick=guard(async()=>{dirty();await preview()});$('force').onchange=guard(async()=>{try{await preview()}catch(e){dirty();throw e}});
$('go').onclick=guard(async()=>{if(!P)throw new Fail('again');const b={...body(),expect:P.fingerprint};P=null;let r;try{r=await api('sync',b,$('go'),'syncing')}catch(e){dirty();throw e}
 show(r,true);AzionCommunity.toast(t(!r.applied?'nothing':r.account.version==='v6'?'synced6':'synced')+(r.partial?' '+t('partial'):''),{severity:r.partial?'warn':'success',duration:8000});
 if(r.action==='create'){const o=el('option',r.list.name+' (#'+r.list.id+')');o.value=r.list.id;$('list').append(o);$('list').value=r.list.id;$('nw').hidden=true}});
// Tema e idioma no cabeçalho. O menu de conta do kit fica oculto: aqui não há sessão.
const th=el('button',null,'azc-header-button theme'),lg=el('select',null,'lang');th.type='button';
[['pt','PT'],['en','EN'],['es','ES']].forEach(x=>{const o=el('option',x[1]);o.value=x[0];lg.append(o)});lg.value=lang;
document.querySelector('.azc-header__right').append(lg,th);
function paintTheme(){const next=AzionCommunity.theme==='dark'?'light':'dark',s=el('span',t(next));th.innerHTML=AzionCommunity.icon(next==='dark'?'moon':'sun');th.append(s);th.title=t(next);th.setAttribute('aria-label',t(next))}
th.onclick=()=>AzionCommunity.setTheme(AzionCommunity.theme==='dark'?'light':'dark');AzionCommunity.onThemeChange(paintTheme);
function paintText(){document.documentElement.lang=LOCALE[lang];document.querySelectorAll('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));
 const by=Object.fromEntries(G.flatMap(g=>g.sources).map(s=>[s.id,s]));document.querySelectorAll('[data-s]').forEach(x=>x.textContent=by[x.dataset.s][x.dataset.k||'name'][lang]);
 if($('list').options[0])$('list').options[0].textContent=t('newList');lg.setAttribute('aria-label',t('language'));document.querySelector('.azc-skip-link').textContent=t('skip');paintTheme();paintAcct();if(V)show(...V);if(E)$('err').textContent=say(E)}
lg.onchange=()=>{lang=lg.value;try{localStorage.setItem(LANG_KEY,lang)}catch{}paintText()};paintText();
`;
