/* ================= DADOS ================= */
const KEY='agencia_db_v1';
let db = JSON.parse(localStorage.getItem(KEY)||'null') || {
  config:{meta:0,pix:''},
  clientes:[], acessos:[], agenda:[], demandas:[], lembretes:[], pagos:{}, entregas:{}, conteudos:[]
};
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const money=v=>'R$ '+(Number(v)||0).toLocaleString('pt-BR',{minimumFractionDigits:2});
const esc=s=>(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mesAtual=()=>new Date().toISOString().slice(0,7);
const hoje=new Date();
document.getElementById('hoje').textContent=hoje.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});

/* ================= NAVEGAÇÃO ================= */
let pg='home';
document.querySelectorAll('nav.tabs button').forEach(b=>b.onclick=()=>go(b.dataset.pg));
function go(p){
  pg=p;
  document.querySelectorAll('nav.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.pg===p));
  document.querySelectorAll('.page').forEach(s=>s.classList.toggle('on','pg-'+p===s.id));
  document.getElementById('fab').style.display=['clientes','acessos'].includes(p)?'flex':'none';
  render();
}
function fabAction(){ if(pg==='clientes')openCliente(); else if(pg==='acessos')openAcesso(); }

/* ================= MODAL ================= */
const modal=document.getElementById('modal'), sheet=document.getElementById('sheet');
modal.onclick=e=>{if(e.target===modal)fechar()};
function abrir(html){sheet.innerHTML=html;modal.classList.add('on')}
function fechar(){modal.classList.remove('on')}
const V=id=>document.getElementById(id)?.value?.trim()||'';

/* ================= CLIENTES ================= */
function openCliente(id){
  const c=db.clientes.find(x=>x.id===id)||{};
  abrir(`<h2>${id?'Editar cliente':'Novo cliente'}</h2>
  <p class="muted">Ficha do formulário de entrada</p>
  <label>Nome do responsável</label><input id="m_nome" value="${esc(c.nome)}">
  <label>Empresa / marca</label><input id="m_emp" value="${esc(c.empresa)}">
  <label>Instagram</label><input id="m_ig" value="${esc(c.ig)}" placeholder="@empresa">
  <label>WhatsApp</label><input id="m_zap" value="${esc(c.zap)}" inputmode="tel">
  <label>E-mail</label><input id="m_email" value="${esc(c.email)}">
  <label>CPF / CNPJ</label><input id="m_doc" value="${esc(c.doc)}" placeholder="000.000.000-00">
  <label>Endereço completo (para contratos)</label><input id="m_end" value="${esc(c.end)}" placeholder="Rua, nº, bairro, cidade, UF, CEP">
  <label>Serviços contratados</label><textarea id="m_serv">${esc(c.servicos)}</textarea>
  <div class="row"><div style="flex:1"><label>Valor mensal (R$)</label><input id="m_valor" inputmode="decimal" value="${c.valor||''}"></div>
  <div style="flex:1"><label>Dia do pagamento</label><input id="m_dia" inputmode="numeric" value="${c.dia||''}" placeholder="10"></div></div>
  <label>Producoes combinadas por mes</label><input id="m_meta" inputmode="numeric" value="${c.metaProd||''}" placeholder="4">
  <label>Status</label><select id="m_status"><option value="ativo" ${c.status!=='inativo'?'selected':''}>Ativo</option><option value="inativo" ${c.status==='inativo'?'selected':''}>Inativo (saiu)</option></select>
  <label>Briefing / respostas do formulário</label><textarea id="m_brief">${esc(c.brief)}</textarea>
  <label>Observações</label><textarea id="m_obs">${esc(c.obs)}</textarea>
  <div class="actions"><button class="btn gold" onclick="salvarCliente('${id||''}')">Salvar</button>
  ${id?`<button class="btn danger" onclick="delCliente('${id}')">Excluir</button>`:''}</div>`);
}
function salvarCliente(id){
  const c={id:id||uid(),nome:V('m_nome'),empresa:V('m_emp'),ig:V('m_ig'),zap:V('m_zap'),email:V('m_email'),doc:V('m_doc'),end:V('m_end'),
    servicos:V('m_serv'),valor:parseFloat(V('m_valor').replace(',','.'))||0,dia:parseInt(V('m_dia'))||1,
    status:V('m_status'),metaProd:parseInt(V('m_meta'))||0,brief:V('m_brief'),obs:V('m_obs')};
  if(!c.empresa&&!c.nome)return alert('Informe pelo menos o nome ou a empresa.');
  const i=db.clientes.findIndex(x=>x.id===id);
  i>=0?db.clientes[i]=c:db.clientes.push(c);
  save();fechar();render();
}
function delCliente(id){if(confirm('Excluir este cliente? Os acessos ligados a ele continuam salvos.')){db.clientes=db.clientes.filter(x=>x.id!==id);save();fechar();render();}}

function renderClientes(){
  const el=document.getElementById('clLista');
  if(!db.clientes.length){el.innerHTML=`<div class="card empty"><span class="serif">Nenhum cliente ainda</span>Toque no + para cadastrar o primeiro.</div>`;return}
  el.innerHTML=db.clientes.map(c=>{
    const k=mesAtual()+'_'+c.id, feitas=db.entregas[k]||0;
    const entregas=c.status!=='inativo'&&c.metaProd?`<hr class="sep"><div class="spread"><span class="muted">Entregas do mes</span>
      <span class="row" style="gap:8px">
      <button class="btn small ghost" onclick="event.stopPropagation();mudarEntrega('${c.id}',-1)">-</button>
      <b class="serif" style="font-size:15px">${feitas} de ${c.metaProd}</b>
      <button class="btn small ghost" onclick="event.stopPropagation();mudarEntrega('${c.id}',1)">+</button></span></div>
      <div style="height:6px;border-radius:99px;background:var(--caramel-soft);margin-top:8px;overflow:hidden">
      <div style="height:100%;width:${Math.min(feitas/c.metaProd*100,100)}%;background:var(--caramel);border-radius:99px"></div></div>`:'';
    return `<div class="card" onclick="openCliente('${c.id}')">
    <div class="spread"><div><b class="serif" style="font-size:17px">${esc(c.empresa||c.nome)}</b>
    <div class="muted">${esc(c.ig)} ${c.ig&&c.zap?'&middot;':''} ${esc(c.zap)}</div></div>
    <span class="row" style="gap:8px" onclick="event.stopPropagation()">
    <button class="btn small ghost" onclick="openMetricas('${c.id}')">Metricas</button>
    <span class="chip ${c.status==='inativo'?'off':'ok'}">${c.status==='inativo'?'inativo':'ativo'}</span></span></div>
    <hr class="sep"><div class="spread"><span class="muted">${esc((c.servicos||'').split('\n')[0]||'')}</span>
    <b>${money(c.valor)}<span class="muted">/mes · dia ${c.dia}</span></b></div>${entregas}</div>`}).join('');
}

/* ================= FINANÇAS ================= */
function togglePago(id){const k=mesAtual()+'_'+id;db.pagos[k]=!db.pagos[k];save();render();}
function renderFin(){
  const ativos=db.clientes.filter(c=>c.status!=='inativo');
  const total=ativos.reduce((s,c)=>s+c.valor,0);
  const pago=ativos.filter(c=>db.pagos[mesAtual()+'_'+c.id]).reduce((s,c)=>s+c.valor,0);
  document.getElementById('fnTotal').textContent=money(total);
  document.getElementById('fnPago').textContent=money(pago);
  document.getElementById('hmTotal').textContent=money(total);
  document.getElementById('hmRecebido').textContent=money(pago);
  document.getElementById('hmClientes').textContent=ativos.length;
  const meta=db.config.meta||total, frac=meta?Math.min(pago/meta,1):0;
  document.getElementById('ringArc').setAttribute('stroke-dasharray',(frac*314).toFixed(0)+' 314');
  document.getElementById('ringPct').textContent=Math.round(frac*100)+'%';
  const el=document.getElementById('fnLista');
  if(!ativos.length){el.innerHTML=`<div class="empty"><span class="serif">Sem clientes ativos</span>Cadastre clientes com valor e dia de pagamento.</div>`;return}
  el.innerHTML=[...ativos].sort((a,b)=>a.dia-b.dia).map(c=>{
    const ok=db.pagos[mesAtual()+'_'+c.id];
    return `<div class="item"><div class="grow"><b>${esc(c.empresa||c.nome)}</b>
    <div class="muted">Vence dia ${c.dia} · ${money(c.valor)}</div></div>
    <button class="chip ${ok?'ok':'pend'}" onclick="togglePago('${c.id}')">${ok?'pago ✓':'pendente'}</button></div>`;
  }).join('');
  const d=hoje.getDate();
  const prox=[...ativos].filter(c=>!db.pagos[mesAtual()+'_'+c.id]).sort((a,b)=>((a.dia-d+31)%31)-((b.dia-d+31)%31)).slice(0,4);
  document.getElementById('hmPagtos').innerHTML=prox.length?prox.map(c=>`<div class="item"><div class="grow"><b>${esc(c.empresa||c.nome)}</b><div class="muted">dia ${c.dia}</div></div><b>${money(c.valor)}</b></div>`).join(''):`<div class="empty">Tudo recebido este mes</div>`;
}

if(!db.entregas)db.entregas={};
function mudarEntrega(id,delta){
  const k=mesAtual()+'_'+id;
  db.entregas[k]=Math.max((db.entregas[k]||0)+delta,0);
  save();render();
}
/* ================= ACESSOS ================= */
function openAcesso(id){
  const a=db.acessos.find(x=>x.id===id)||{};
  const opts=db.clientes.map(c=>`<option value="${c.id}" ${a.clienteId===c.id?'selected':''}>${esc(c.empresa||c.nome)}</option>`).join('');
  abrir(`<h2>${id?'Editar acesso':'Novo acesso'}</h2>
  <label>Plataforma</label><input id="m_plat" value="${esc(a.plataforma)}" placeholder="Instagram, Facebook, Gmail, Meta BM">
  <label>Cliente (ou deixe em "Agência")</label><select id="m_cli"><option value="">Agência (meu)</option>${opts}</select>
  <label>Usuário / e-mail</label><input id="m_user" value="${esc(a.user)}" autocapitalize="none">
  <label>Senha</label><input id="m_pass" value="${esc(a.pass)}" autocapitalize="none">
  <label>Códigos de reserva / backup</label><textarea id="m_cod" placeholder="Um por linha">${esc(a.codigos)}</textarea>
  <label>Observações (e-mail de recuperação, 2FA)</label><textarea id="m_aobs">${esc(a.obs)}</textarea>
  <div class="actions"><button class="btn gold" onclick="salvarAcesso('${id||''}')">Salvar</button>
  ${id?`<button class="btn danger" onclick="delAcesso('${id}')">Excluir</button>`:''}</div>`);
}
function salvarAcesso(id){
  const a={id:id||uid(),plataforma:V('m_plat'),clienteId:V('m_cli'),user:V('m_user'),pass:V('m_pass'),codigos:V('m_cod'),obs:V('m_aobs')};
  if(!a.plataforma)return alert('Informe a plataforma.');
  const i=db.acessos.findIndex(x=>x.id===id);
  i>=0?db.acessos[i]=a:db.acessos.push(a);
  save();fechar();render();
}
function delAcesso(id){if(confirm('Excluir este acesso?')){db.acessos=db.acessos.filter(x=>x.id!==id);save();fechar();render();}}
function copiar(t,btn){navigator.clipboard.writeText(t).then(()=>{const o=btn.textContent;btn.textContent='✓';setTimeout(()=>btn.textContent=o,900)})}
function renderAcessos(){
  const el=document.getElementById('acLista');
  if(!db.acessos.length){el.innerHTML=`<div class="card empty"><span class="serif">Nenhum acesso salvo</span>Toque no + para guardar logins, senhas e códigos de reserva.</div>`;return}
  const nome=cid=>{const c=db.clientes.find(x=>x.id===cid);return c?(c.empresa||c.nome):'Agência'};
  el.innerHTML=db.acessos.map(a=>`<div class="card">
    <div class="spread"><div><b class="serif" style="font-size:16px">${esc(a.plataforma)}</b> <span class="muted">· ${esc(nome(a.clienteId))}</span></div>
    <button class="icon-btn" onclick="openAcesso('${a.id}')"><svg viewBox="0 0 24 24"><path d="M17 3l4 4L8 20H4v-4z"/></svg></button></div>
    <hr class="sep">
    <div class="spread"><span class="secret">${esc(a.user)}</span><button class="btn small ghost" onclick="copiar('${esc(a.user)}',this)">copiar</button></div>
    <div class="spread" style="margin-top:6px"><span class="secret blur" onclick="this.classList.toggle('blur')">${esc(a.pass)}</span><button class="btn small ghost" onclick="copiar('${esc(a.pass)}',this)">copiar</button></div>
    ${a.codigos?`<div style="margin-top:6px" class="muted">Códigos de reserva <span class="secret blur" style="display:block" onclick="this.classList.toggle('blur')">${esc(a.codigos)}</span></div>`:''}
    ${a.obs?`<div class="muted" style="margin-top:6px">${esc(a.obs)}</div>`:''}</div>`).join('');
}

/* ================= AGENDA ================= */
function openDemanda(){abrir(`<h2>Nova demanda</h2><label>O que precisa ser feito hoje?</label><input id="m_dem"><div class="actions"><button class="btn gold" onclick="addDemanda()">Adicionar</button></div>`);setTimeout(()=>document.getElementById('m_dem').focus(),100)}
function addDemanda(txt){const t=txt||V('m_dem');if(!t)return;db.demandas.push({id:uid(),texto:t,feito:false});save();fechar();render();}
function toggleDemanda(id){const d=db.demandas.find(x=>x.id===id);d.feito=!d.feito;save();render();}
function delDemanda(id){db.demandas=db.demandas.filter(x=>x.id!==id);save();render();}
function openLembrete(){abrir(`<h2>Novo lembrete</h2><label>Lembrete</label><input id="m_lem"><div class="actions"><button class="btn gold" onclick="addLembrete()">Adicionar</button></div>`);setTimeout(()=>document.getElementById('m_lem').focus(),100)}
function addLembrete(txt){const t=txt||V('m_lem');if(!t)return;db.lembretes.push({id:uid(),texto:t});save();fechar();render();}
function delLembrete(id){db.lembretes=db.lembretes.filter(x=>x.id!==id);save();render();}
function renderTarefas(){
  document.getElementById('hmDemandas').innerHTML=db.demandas.length?db.demandas.map(d=>`<div class="item">
    <button class="check ${d.feito?'done':''}" onclick="toggleDemanda('${d.id}')">✓</button>
    <div class="grow ${d.feito?'done-text':''}">${esc(d.texto)}</div>
    <button class="icon-btn" onclick="delDemanda('${d.id}')"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('')
    :`<div class="empty">Sem demandas. Dia livre</div>`;
  document.getElementById('hmLembretes').innerHTML=db.lembretes.length?db.lembretes.map(l=>`<div class="item"><div class="grow">${esc(l.texto)}</div>
    <button class="icon-btn" onclick="delLembrete('${l.id}')"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('')
    :`<div class="empty">Nenhum lembrete.</div>`;
}

/* ================= CONTEUDO / METRICAS ================= */
if(!db.metricas)db.metricas=[];
const NOMES_MES={'01':'Janeiro','02':'Fevereiro','03':'Marco','04':'Abril','05':'Maio','06':'Junho','07':'Julho','08':'Agosto','09':'Setembro','10':'Outubro','11':'Novembro','12':'Dezembro'};
const mesNome=m=>NOMES_MES[m.slice(5)]+' de '+m.slice(0,4);
const pct=(a,b)=>b?((a-b)/b*100):0;
const seta=d=>d>0?`<span style="color:var(--sage-ink)">&#9650; ${d>0?'+':''}${d.toLocaleString('pt-BR')}</span>`:d<0?`<span style="color:var(--blush-ink)">&#9660; ${d.toLocaleString('pt-BR')}</span>`:`<span class="muted">estavel</span>`;
function openMetricas(cid){
  const c=db.clientes.find(x=>x.id===cid);if(!c)return;
  const regs=db.metricas.filter(m=>m.clienteId===cid).sort((a,b)=>b.mes.localeCompare(a.mes));
  const linhas=regs.map((m,i)=>{
    const ant=regs[i+1];
    const dSeg=ant?m.seg-ant.seg:0, dAlc=ant?m.alc-ant.alc:0;
    return `<div class="item"><div class="grow">
      <b class="serif" style="font-style:italic">${mesNome(m.mes)}</b>
      <div class="muted" style="margin-top:3px">Seguidores <b>${m.seg.toLocaleString('pt-BR')}</b> ${ant?seta(dSeg):''}</div>
      <div class="muted">Alcance <b>${m.alc.toLocaleString('pt-BR')}</b> ${ant?seta(dAlc):''}</div>
      <div class="muted">Engajamento <b>${m.eng}%</b>${ant?' '+seta(+(m.eng-ant.eng).toFixed(1)).replace('estavel','estavel'):''}</div>
      ${m.obs?`<div class="muted" style="margin-top:2px">${esc(m.obs)}</div>`:''}</div>
      <div style="display:flex;flex-direction:column;gap:6px">
      <button class="icon-btn" onclick="openMetForm('${cid}','${m.id}')"><svg viewBox="0 0 24 24"><path d="M17 3l4 4L8 20H4v-4z"/></svg></button>
      <button class="icon-btn" onclick="copiarResumo('${m.id}',this)"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg></button>
      </div></div>`;
  }).join('');
  abrir(`<h2>Metricas de ${esc(c.empresa||c.nome)}</h2>
  <p class="muted">Copie os numeros do Meta Business Suite uma vez por mes. As setas comparam com o mes anterior.</p>
  <div class="card" style="margin-top:14px">${linhas||`<div class="empty"><span class="serif">Nenhum registro</span>Registre o primeiro mes para comecar a acompanhar.</div>`}</div>
  <div class="actions"><button class="btn gold" onclick="openMetForm('${cid}')">Registrar mes</button>
  <button class="btn ghost" onclick="fechar()">Fechar</button></div>`);
}
function openMetForm(cid,id){
  const m=db.metricas.find(x=>x.id===id)||{mes:mesAtual()};
  abrir(`<h2>${id?'Editar registro':'Registrar mes'}</h2>
  <label>Mes de referencia</label><input id="m_mmes" type="month" value="${m.mes}">
  <div class="row" style="gap:10px">
    <div style="flex:1"><label>Seguidores</label><input id="m_mseg" inputmode="numeric" value="${m.seg??''}"></div>
    <div style="flex:1"><label>Alcance</label><input id="m_malc" inputmode="numeric" value="${m.alc??''}"></div>
  </div>
  <label>Engajamento (%)</label><input id="m_meng" inputmode="decimal" value="${m.eng??''}" placeholder="4.2">
  <label>Observacao (opcional)</label><input id="m_mobs" value="${esc(m.obs)}" placeholder="Reel viralizou, campanha ativa...">
  <div class="actions"><button class="btn gold" onclick="salvarMetrica('${cid}','${id||''}')">Salvar</button>
  ${id?`<button class="btn danger" onclick="delMetrica('${cid}','${id}')">Excluir</button>`:''}</div>`);
}
function salvarMetrica(cid,id){
  const m={id:id||uid(),clienteId:cid,mes:V('m_mmes')||mesAtual(),
    seg:parseInt(V('m_mseg').replace(/\D/g,''))||0,alc:parseInt(V('m_malc').replace(/\D/g,''))||0,
    eng:parseFloat(V('m_meng').replace(',','.'))||0,obs:V('m_mobs')};
  if(!m.seg&&!m.alc)return alert('Informe pelo menos seguidores ou alcance.');
  const dup=db.metricas.find(x=>x.clienteId===cid&&x.mes===m.mes&&x.id!==m.id);
  if(dup)return alert('Ja existe registro para '+mesNome(m.mes)+'. Edite o existente.');
  const i=db.metricas.findIndex(x=>x.id===id);
  i>=0?db.metricas[i]=m:db.metricas.push(m);
  save();openMetricas(cid);
}
function delMetrica(cid,id){if(confirm('Excluir este registro?')){db.metricas=db.metricas.filter(x=>x.id!==id);save();openMetricas(cid);}}
function copiarResumo(id,btn){
  const m=db.metricas.find(x=>x.id===id);if(!m)return;
  const c=db.clientes.find(x=>x.id===m.clienteId);
  const regs=db.metricas.filter(x=>x.clienteId===m.clienteId).sort((a,b)=>b.mes.localeCompare(a.mes));
  const ant=regs[regs.indexOf(m)+1];
  let t='Resumo de '+mesNome(m.mes)+' - '+(c?(c.empresa||c.nome):'')+'\n';
  t+='Seguidores: '+m.seg.toLocaleString('pt-BR');
  if(ant){const d=m.seg-ant.seg;t+=' ('+(d>=0?'+':'')+d.toLocaleString('pt-BR')+', '+(d>=0?'+':'')+pct(m.seg,ant.seg).toFixed(1)+'% no mes)'}
  t+='\nAlcance: '+m.alc.toLocaleString('pt-BR');
  if(ant){const d=pct(m.alc,ant.alc);t+=' ('+(d>=0?'+':'')+d.toFixed(1)+'%)'}
  t+='\nEngajamento: '+m.eng+'%';
  if(ant)t+=' (mes anterior: '+ant.eng+'%)';
  if(m.obs)t+='\nDestaque: '+m.obs;
  t+='\n\nSeguimos crescendo com consistencia. Qualquer duvida sobre os numeros, e so me chamar!';
  navigator.clipboard.writeText(t).then(()=>{const o=btn.innerHTML;btn.innerHTML='ok';setTimeout(()=>btn.innerHTML=o,900)});
}

/* ================= BACKUP ================= */
function exportar(){
  const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='backup-agencia-'+new Date().toISOString().slice(0,10)+'.json';a.click();
}
function importar(ev){
  const f=ev.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{db=JSON.parse(r.result);save();init();alert('Backup restaurado!')}catch{alert('Arquivo inválido.')}};
  r.readAsText(f);
}

/* ================= RENDER ================= */
function render(){renderClientes();renderFin();renderAcessos();renderTarefas();}
function init(){
  const h=new Date().getHours();
  document.getElementById('oi').innerHTML=h<12?'Bom dia, <i>Bianca</i>':h<18?'Boa tarde, <i>Bianca</i>':'Boa noite, <i>Bianca</i>';
  go('home');
}
init();

if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  });
}
