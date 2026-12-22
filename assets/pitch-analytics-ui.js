(function(){
  'use strict';
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;};
  const fmt=(value,digits=0)=>Number.isFinite(value)?value.toLocaleString('it-IT',{minimumFractionDigits:digits,maximumFractionDigits:digits}):'\u2014';
  const outcomes={goal:'Gol',saved:'Parato',miss:'Fuori',blocked:'Respinto',post:'Legno',other:'Altro'};
  const minute=shot=>shot.minute==null?'':`${shot.minute}${shot.added?`+${shot.added}`:''}'`;
  function selectField(label,values){const wrap=el('label','pitch-filter');wrap.append(el('span','',label));const select=el('select');for(const [value,name] of values){const option=el('option','',name);option.value=value;select.append(option);}wrap.append(select);return {wrap,select};}
  function button(label,selected){const node=el('button','pitch-toggle',label);node.type='button';node.setAttribute('aria-pressed',String(selected));return node;}
  function shotMap(data,match){
    if(!Array.isArray(data.shots)||!data.shots.length)return null;
    const root=el('section','pitch-analysis-section');root.append(el('h3','','Mappa dei tiri'));
    let side=data.juventusSide||'home',chosen=null;
    const controls=el('div','pitch-controls'),teams=el('div','pitch-segments');teams.setAttribute('aria-label','Squadra');
    const home=button(match.home,side==='home'),away=button(match.away,side==='away');teams.append(home,away);controls.append(teams);
    const player=selectField('Calciatore',[['all','Tutti i calciatori']]),outcome=selectField('Esito',[['all','Tutti gli esiti'],...Object.entries(outcomes)]);controls.append(player.wrap,outcome.wrap);root.append(controls);
    const summary=el('p','pitch-summary');summary.setAttribute('aria-live','polite');root.append(summary);
    const layout=el('div','shot-layout'),pitch=el('div','shot-pitch');pitch.setAttribute('aria-label','Campo di gioco, direzione di attacco verso destra');
    pitch.innerHTML='<svg aria-hidden="true" viewBox="0 0 105 68" preserveAspectRatio="none"><rect x=".5" y=".5" width="104" height="67"/><path d="M52.5 .5V67.5 M.5 13.84H16.5V54.16H.5 M104.5 13.84H88.5V54.16H104.5 M.5 24.84H5.5V43.16H.5 M104.5 24.84H99.5V43.16H104.5"/><circle cx="52.5" cy="34" r="9.15"/><circle class="pitch-spot" cx="52.5" cy="34" r=".25"/><circle class="pitch-spot" cx="11" cy="34" r=".25"/><circle class="pitch-spot" cx="94" cy="34" r=".25"/><path d="M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3 M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3 M.5 30.34H0V37.66H.5 M104.5 30.34H105V37.66H104.5"/></svg>';
    const dots=el('div','shot-dots');pitch.append(dots);
    const info=el('div','shot-side'),detail=el('div','shot-detail');detail.setAttribute('aria-live','polite');const list=el('div','shot-list');list.setAttribute('aria-label','Elenco tiri');info.append(detail,list);layout.append(pitch,info);root.append(layout);
    const legend=el('div','shot-legend');for(const [key,label] of Object.entries(outcomes)){const item=el('span','');item.append(el('i','shot-symbol shot-'+key),document.createTextNode(label));legend.append(item);}legend.append(el('span','shot-scale','Dimensione = xG'));root.append(legend);
    const note=el('p','source-note','Direzione di attacco verso destra per entrambe le squadre. Autogol esclusi.');root.append(note);
    const selection=()=>data.shots.filter(shot=>shot.side===side&&(player.select.value==='all'||shot.playerId===player.select.value)&&(outcome.select.value==='all'||shot.outcome===outcome.select.value));
    function choose(shot){chosen=shot;detail.replaceChildren();if(!shot){detail.append(el('p','','Nessun tiro per i filtri selezionati.'));return;}
      detail.append(el('span','shot-detail-minute',`${minute(shot)} ${outcomes[shot.outcome]||'Altro'}`),el('strong','',shot.player),el('span','','xG '+fmt(shot.xg,2)+(Number.isFinite(shot.xgot)?' · xGOT '+fmt(shot.xgot,2):'')));
      for(const node of [...dots.children,...list.children])node.setAttribute('aria-pressed',String(node.dataset.shot===shot.id));
    }
    function render(){const shots=selection(),mapped=data.shots.filter(shot=>shot.side===side).length;summary.textContent=`${shots.length} tiri · ${fmt(shots.reduce((sum,shot)=>sum+shot.xg,0),2)} xG (somma dei tiri)`+(data.shotTotals?.[side]>mapped?` · Coordinate: ${mapped}/${data.shotTotals[side]}`:'');dots.replaceChildren();list.replaceChildren();
      for(const shot of shots){const label=`${minute(shot)} ${shot.player} · ${outcomes[shot.outcome]} · xG ${fmt(shot.xg,2)}`;
        const dot=el('button','shot-dot shot-'+shot.outcome);dot.type='button';dot.dataset.shot=shot.id;dot.setAttribute('aria-label',label);dot.title=label;dot.style.left=`${shot.x/105*100}%`;dot.style.top=`${shot.y/68*100}%`;dot.style.setProperty('--shot-size',`${Math.round(11+Math.sqrt(shot.xg)*23)}px`);dot.onclick=()=>choose(shot);dots.append(dot);
        const row=el('button','shot-row');row.type='button';row.dataset.shot=shot.id;row.append(el('i','shot-symbol shot-'+shot.outcome),el('span','shot-row-player',`${minute(shot)} ${shot.player}`),el('span','',fmt(shot.xg,2)));row.setAttribute('aria-label',label);row.onclick=()=>choose(shot);list.append(row);
      }choose(shots.find(shot=>shot.id===chosen?.id)||shots.find(shot=>shot.outcome==='goal')||shots[0]||null);}
    function changeTeam(next){side=next;chosen=null;home.setAttribute('aria-pressed',String(side==='home'));away.setAttribute('aria-pressed',String(side==='away'));player.select.replaceChildren();const all=el('option','','Tutti i calciatori');all.value='all';player.select.append(all);const unique=new Map(data.shots.filter(shot=>shot.side===side&&shot.playerId).map(shot=>[shot.playerId,shot.player]));for(const [id,name] of [...unique].sort((a,b)=>a[1].localeCompare(b[1],'it'))){const option=el('option','',name);option.value=id;player.select.append(option);}render();}
    home.onclick=()=>changeTeam('home');away.onclick=()=>changeTeam('away');player.select.onchange=render;outcome.select.onchange=render;changeTeam(side);return root;
  }
  const attack=[['xg','xG',2],['xa','xA',2],['goals','Gol'],['assists','Assist'],['shots','Tiri'],['chances','Occasioni create']];
  const build=[['passAccuracy','Passaggi riusciti',1,'%'],['xt','xT',2],['progressivePasses','Pass. progressivi'],['progressiveCarries','Conduz. progressive'],['chances','Occasioni create']];
  const defend=[['defensive','Azioni difensive'],['saves','Parate'],['goalsPrevented','Gol evitati',2]];
  function playersTable(players,{season=false,covered=0,played=0}={}){
    if(!Array.isArray(players)||!players.length)return null;
    const root=el('section','pitch-analysis-section');root.append(el('h3','',season?'Statistiche individuali Juventus · stagione':'Statistiche individuali Juventus'));
    if(season)root.append(el('p','source-note',`${covered}/${played} partite con dati individuali · solamente presenze con la Juventus`));
    const groups={Attacco:attack,Costruzione:season?build.filter(row=>['passAccuracy','chances'].includes(row[0])):build,Difesa:defend};
    const buttons=el('div','pitch-segments');buttons.setAttribute('aria-label','Categoria statistiche');root.append(buttons);
    if(season)root.append(el('p','source-note','* Valore parziale: il dato non è disponibile per tutte le presenze. — Dato non disponibile.'));else root.append(el('p','source-note','— Dato non disponibile.'));
    const scroll=el('div','pitch-player-scroll');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Tabella statistiche individuali');const table=el('table','pitch-player-table');scroll.append(table);root.append(scroll);
    let group='Attacco',sort='xg',descending=true;
    function metricValue(row,key){if(key==='minutes'||key==='appearances')return row[key];const values=season?row.totals:row;
      if(key==='passAccuracy')return values?.passTotal>0?values.passSuccess/values.passTotal*100:null;return values?.[key]??null;}
    function coverage(row,key){if(!season||['minutes','appearances'].includes(key))return row.appearances;return key==='passAccuracy'?Math.min(row.coverage?.passSuccess||0,row.coverage?.passTotal||0):row.coverage?.[key]||0;}
    function draw(){table.replaceChildren();const columns=[...groups[group],...(season?[['appearances','Pres.']]:[]),['minutes','Min.']];
      const thead=el('thead'),header=el('tr');const name=el('th','','Giocatore');name.scope='col';header.append(name);
      for(const [key,label] of columns){const th=el('th');th.scope='col';if(sort===key)th.setAttribute('aria-sort',descending?'descending':'ascending');const b=el('button','pitch-sort',label+(sort===key?(descending?' ↓':' ↑'):''));b.type='button';b.onclick=()=>{if(sort===key)descending=!descending;else{sort=key;descending=true;}draw();table.querySelector(`button[data-column="${key}"]`)?.focus();};b.dataset.column=key;th.append(b);header.append(th);}thead.append(header);table.append(thead);
      const tbody=el('tbody');const ordered=[...players].sort((a,b)=>{const av=metricValue(a,sort),bv=metricValue(b,sort);if(av==null)return bv==null?a.name.localeCompare(b.name,'it'):1;if(bv==null)return -1;return (descending?bv-av:av-bv)||a.name.localeCompare(b.name,'it');});
      for(const row of ordered){const tr=el('tr'),label=el('th','',row.name);label.scope='row';tr.append(label);for(const [key,,digits=0,unit=''] of columns){const n=metricValue(row,key),partial=season&&Number.isFinite(n)&&coverage(row,key)<row.appearances;const td=el('td','',fmt(n,digits)+(Number.isFinite(n)?unit:'')+(partial?'*':''));if(partial)td.title=`Dato disponibile in ${coverage(row,key)} su ${row.appearances} presenze`;tr.append(td);}tbody.append(tr);}table.append(tbody);}
    for(const category of Object.keys(groups)){const b=button(category,category===group);b.onclick=()=>{group=category;sort=groups[group][0][0];descending=true;for(const child of buttons.children)child.setAttribute('aria-pressed',String(child.textContent===group));draw();};buttons.append(b);}
    draw();return root;
  }
  window.ICVPitchAnalytics={shotMap,playersTable};
})();
