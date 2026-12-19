(() => {
  const $ = id => document.getElementById(id);
  const api = window.AestubeCommunity;
  const state = api.moderation;
  state.accounts ??= {};
  state.results ??= {};
  const kinds = {all:'Все',user:'Пользователи',video:'Видео',comment:'Комментарии',msg:'Обратная связь',doc:'Документы',pay:'Оплаты'};
  const roles = {none:'Без роли',...Object.fromEntries(Object.entries(api.roles).map(([id,r])=>[id,r.label]))};
  const levels = {regular:'Обычный',plus:'PLUS',pro:'PRO'};
  const labels = {user:'Назначить',video:'Смотреть',msg:'Открыть',doc:'Проверить',pay:'Сверить'};
  const glyphs = {user:'users',msg:'<path d="M3 5h18v12H9l-6 4Z"/><path d="M7 9h10M7 13h6"/>',doc:'<path d="M5 2h10l4 4v16H5ZM14 2v6h5M9 12h6M9 16h4"/>',pay:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>'};
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const data = [
    ['doc','elena','Подтверждение роли «Врач»','doctor','Диплом о высшем образовании','Лечебное дело · 2018 г.\nАккредитация по специальности «Косметология» до 2029 г.'],
    ['video','gulnur','Трансплантация волос','highlight-hair.jpg','Короткое видео · 12 сек','Как проходит процедура трансплантации волос.'],
    ['user','irina','Новая регистрация'],
    ['pay','natalia','Подключение PLUS','plus','990 ₽'],
    ['msg','people','Не открывается приглашение','','','После входа по ссылке вижу сообщение «Срок истёк». Как запросить новое приглашение у автора?'],
    ['doc','people','Подтверждение роли «Клиника»','clinic','Лицензия на медицинскую деятельность','ООО «Пипл энд Скин» · Косметология\nСтатус лицензии: действует бессрочно.'],
    ['user','olga','Новая регистрация'],
    ['pay','lisboa','Подключение PRO','pro','2 490 ₽'],
    ['doc','natalia','Подтверждение роли «Обучающий центр»','training','Образовательная лицензия','Учебный центр «Практика» · Дополнительное образование\nПредставитель: Наталья Орлова.'],
    ['msg','davin','Замена обложки видео','','','Можно ли заменить обложку ролика после публикации, сохранив просмотры?'],
    ['user','elena','Новая регистрация'],
    ['user','natalia','Новая регистрация']
  ];
  const tasks = data.map(([kind,user,title,value,file,detail],i)=>({kind,user,title,value,file,detail,id:kind+'-'+user,age:[3,8,14,19,26,38,51,73,92,114,139,168][i]}));
  const others = api.allAuthors().filter(a=>!tasks.some(t=>t.kind==='user'&&t.user===a.id))
    .map(a=>({kind:'user',user:a.id,id:'user-'+a.id,title:'Профиль пользователя',existing:true}));
  labels.comment='Проверить';
  glyphs.comment='<path d="M21 11a9 9 0 0 1-13 8l-5 2 1.5-5A9 9 0 1 1 21 11Z"/><path d="M8 10h8M8 14h5"/>';
  const list = ()=>[...tasks,...api.commentList()].sort((a,b)=>a.age-b.age).concat(others);
  const dialog = $('review');
  let kind='all';
  const stats = [
    ['Регистрации',[4,38,156],[1,3,2,4,3,6,5,4,7,5,6,8]],
    ['Новые видео',[1,17,82],[1,1,3,2,2,4,3,6,5,3,4,5]],
    ['Просмотры',[2846,19620,82309],[2,4,3,6,5,8,10,7,9,10,8,12]],
    ['Комментарии',[36,247,1032],[2,3,5,3,4,7,4,6,8,5,6,9]]
  ];
  function metrics(){
    const n=Number($('period').querySelector(':checked').value);
    $('metrics').innerHTML=stats.map(([label,values,series],i)=>{
      const points=series.map((v,j)=>j*20+','+(32-2.4*series[(j+n*3)%series.length])).join(' ');
      const color=['#2c5d9f','#ad57a2','#388c86','#8271be'][i];
      return `<article>${label}<strong>${values[n].toLocaleString('ru-RU')}</strong><svg aria-hidden="true" viewBox="0 0 220 36" preserveAspectRatio="none"><polygon points="0,36 ${points} 220,36" fill="${color}" opacity=".09"/><polyline points="${points}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/></svg></article>`;
    }).join('');
  }
  function person(a){
    return `<div class="person-line">${a.avatar ? '<img class="mod-avatar" src="'+a.avatar+'" alt="">' : '<span class="mod-avatar">'+a.initials+'</span>'}<div><strong>${escape(a.name)}</strong><small>${a.id}@example.com</small></div></div>`;
  }
  function render(){
    const status=$('status').querySelector(':checked').value, q=$('query').value.trim().toLowerCase();
    const pool=list().filter(t=>{
      const a=api.findAuthor(t.user);
      const done=!!state.results[t.id]||t.existing;
      return (status==='done')===!!done&&
        [a.name,a.id+'@example.com',t.title,t.detail,t.file,roles[a.role],levels[a.level]].join(' ').toLowerCase().includes(q);
    });
    const filtered=k=>pool.filter(t=>k==='all'||t.kind===k);
    $('kinds').innerHTML=Object.entries(kinds).map(([k,label])=>`<button data-kind="${k}" aria-pressed="${kind===k}">${label}<b>${filtered(k).length}</b></button>`).join('');
    const rows=filtered(kind);
    $('queue').innerHTML=rows.map(t=>{
      const a=api.findAuthor(t.user), result=state.results[t.id];
      const symbol=t.kind==='video' ? '<img class="mod-type video" src="assets/'+t.value+'" alt="">' :
        '<span class="mod-type '+t.kind+'">'+(t.kind==='user'?icon('users'):'<svg class="icon" viewBox="0 0 24 24">'+glyphs[t.kind]+'</svg>')+'</span>';
      const sub=t.kind==='user'?roles[a.role]+' · '+levels[a.level]:t.kind==='pay'?t.file+' · 1 месяц':t.file||kinds[t.kind];
      return `<article class="mod-row"><div class="person-line">${symbol}<div><strong class="mod-preview">${escape(t.title)}</strong><small>${t.kind==='comment'?'Комментарий · ':''}${escape(sub)}</small></div></div>${person(a)}
        <div class="mod-state ${result?.denied?'denied':result||t.existing?'done':''}">${result?.label || (t.existing?'Активен':t.kind==='comment'?'Новый':'Новая')}<small>${t.existing?'ID '+a.number:t.age===0?'':t.age<60?t.age+' мин назад':Math.floor(t.age/60)+' ч назад'}</small></div>
        <button class="button button--small ${result||t.existing?'button--secondary':'button--outline'}" data-task="${t.id}">${t.kind==='user'?'Изменить':result?'Подробнее':labels[t.kind]}</button></article>`;
    }).join('') || '<div class="mod-empty">Нет заявок по выбранным условиям</div>';
  }
  function open(title,html){
    dialog.innerHTML=`<div class="review-head"><h2 id="review-title">${title}</h2><button class="button button--icon button--secondary" aria-label="Закрыть" id="dismiss">×</button></div>${html}`;
    $('dismiss').onclick=()=>dialog.close();
    if(!dialog.open)dialog.showModal();
  }
  dialog.onclose=()=>dialog.replaceChildren();
  function save(){
    try {localStorage.setItem(api.moderationKey,JSON.stringify(state));}
    catch {showToast('Не удалось сохранить изменения в браузере');location.reload();return;}
    dialog.close();render();showToast('Изменения сохранены в прототипе');
  }
  function select(id,title,items,current){
    return `<label>${title}<select id="${id}">${Object.entries(items).map(([key,label])=>'<option value="'+key+'" '+(current===key?'selected':'')+'>'+label+'</option>').join('')}</select></label>`;
  }
  function reviewComment(t){
    const a=api.findAuthor(t.user), old=state.results[t.id];
    const blocked=state.accounts[a.id]?.blocked;
    const body=person(a)+'<small>Актуальное · '+escape(t.file)+'</small><div class="mod-paper">'+escape(t.detail)+'</div>';
    open('Комментарий',body+
      (old?'<p>'+old.label+' · '+old.date+'</p>':'')+
      (blocked?'<p>Пользователь заблокирован</p>':'')+
      '<div class="review-actions">'+
      (!old?'<button class="button button--primary" id="keep">Оставить</button>':'')+
      (!old?.removed?'<button class="button button--danger" id="remove">Удалить комментарий</button>':'')+
      '<button class="button button--outline" id="block">'+(blocked?'Разблокировать':'Заблокировать')+' пользователя</button></div>');
    function decide(label,removed){
      state.results[t.id]={label,removed,denied:removed,date:new Date().toLocaleString('ru-RU')};
      save();
    }
    if($('keep'))$('keep').onclick=()=>decide('Оставлен',false);
    function confirmAction(user){
      const title=!user?'Удалить комментарий?':blocked?'Разблокировать пользователя?':'Заблокировать пользователя?';
      const info=!user?'Скроется только этот комментарий. Автор сможет писать новые.':blocked?'Автор снова сможет писать комментарии. Удалённые сообщения не восстановятся.':'Автор не сможет писать новые комментарии. Этот комментарий будет удалён, остальные сохранятся.';
      open(title,body+'<p>'+info+'</p><div class="review-actions"><button class="button button--secondary" id="back">Отмена</button><button class="button button--danger" id="confirm">'+(!user?'Удалить':blocked?'Разблокировать':'Заблокировать')+'</button></div>');
      $('back').onclick=()=>reviewComment(t);
      $('confirm').onclick=()=>{
        if(user)(state.accounts[a.id]??={}).blocked=!blocked;
        if(user&&blocked)return save();
        decide(user?'Блокировка':'Удалён',true);
      };
    }
    if($('remove'))$('remove').onclick=()=>confirmAction(false);
    $('block').onclick=()=>confirmAction(true);
  }
  function review(t){
    if(t.kind==='comment')return reviewComment(t);
    const a=api.findAuthor(t.user), old=state.results[t.id], editable=t.kind==='user'||!old;
    const actions={user:'Сохранить',video:'Одобрить видео',doc:'Подтвердить роль',pay:'Подтвердить оплату',msg:'Закрыть обращение'};
    const success={user:'Проверен',video:'Одобрено',doc:'Подтверждено',pay:'Подтверждено',msg:'Закрыто'};
    const content={
      user:select('role','Роль',roles,a.role)+select('level','Уровень',levels,a.level),
      video:`<video controls playsinline poster="assets/${t.value}" src="assets/highlight-demo.mp4"></video><p>${t.detail}</p>`,
      doc:`<div class="mod-paper"><strong>${t.file}</strong>${a.name}\n${t.detail}\n<small>Демонстрационная выписка · № Д-${a.number}08</small></div>`,
      pay:`<div class="mod-paper"><strong>Платёж № ${a.number}402 · ${t.file}</strong>Тариф ${levels[t.value]} · 1 месяц\nСпособ оплаты: банковская карта\nСтатус платёжной системы: успешно\n<small>Демонстрационная операция</small></div>`,
      msg:`<div class="mod-paper">${t.detail}</div>`
    };
    const effect=t.kind==='doc'?'Роль: '+roles[a.role]+' → '+roles[t.value]:t.kind==='pay'?'Уровень: '+levels[a.level]+' → '+levels[t.value]:'';
    open(t.title,person(a)+`<p><a href="${api.profileURL(a)}" target="_blank" rel="noopener">Открыть профиль ↗</a></p>`+content[t.kind]+
      (editable ? `<form id="action">${effect?'<p>'+effect+'</p>':''}
      ${t.kind==='msg'?'<label>Ответ пользователю<textarea id="note" placeholder="Текст ответа"></textarea></label><small>Ответ сохранится локально, письмо не отправится.</small>':t.kind!=='user'?'<label hidden id="reason">Причина отклонения<textarea id="note"></textarea></label>':''}
      <div class="review-actions">${t.kind==='user'?'':t.kind==='msg'?'<button class="button button--outline" value="reply">Ответить и закрыть</button>':'<button type="button" class="button button--danger" id="deny">Отклонить</button>'}
      <button class="button button--primary" value="approve" id="approve">${actions[t.kind]}</button></div></form>`:
      `<div class="mod-paper"><strong>${old.label} · ${old.date}</strong>${escape(old.note)}</div>`));
    if(!editable)return;
    let denied=false;
    if($('deny'))$('deny').onclick=()=>{
      denied=!denied;
      $('reason').hidden=!denied;
      $('note').setCustomValidity('');
      $('deny').textContent=denied?'Отмена':'Отклонить';
      $('approve').textContent=denied?'Подтвердить отклонение':actions[t.kind];
      if(denied)$('note').focus();
    };
    $('action').onsubmit=e=>{
      e.preventDefault();
      const note=$('note')?.value.trim()||'';
      if((denied||e.submitter?.value==='reply')&&!note){
        $('note').setCustomValidity('Заполните поле');$('note').reportValidity();
        $('note').oninput=()=>$('note').setCustomValidity('');return;
      }
      const account=state.accounts[a.id]??={};
      if(t.kind==='user')Object.assign(account,{role:$('role').value,level:$('level').value});
      if(!denied&&t.kind==='doc')account.role=t.value;
      if(!denied&&t.kind==='pay')account.level=t.value;
      state.results[t.id]={denied,label:denied?'Отклонено':t.kind==='msg'&&note?'Ответ сохранён':success[t.kind],note:denied||t.kind==='msg'?note:'',date:new Date().toLocaleString('ru-RU')};
      save();
    };
  }
  $('period').onchange=metrics;
  $('query').oninput=render;
  $('status').onchange=render;
  $('kinds').onclick=e=>{const b=e.target.closest('[data-kind]');if(b){kind=b.dataset.kind;render()}};
  $('queue').onclick=e=>{const b=e.target.closest('[data-task]');if(b)review(list().find(t=>t.id===b.dataset.task))};
  window.addEventListener('storage',e=>{if(e.key==='aestube-highlights-v1')render()});
  metrics();render();
})();
