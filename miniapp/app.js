(function () {
  'use strict';
  const C = window.MN_CORE, config = window.MN_CONFIG, texts = window.MN_TEXT;
  const sdk = window.Telegram?.WebApp;
  const inTelegram = Boolean(sdk && sdk.platform && sdk.platform !== 'unknown');
  const canPrefill = () => inTelegram && typeof sdk.openTelegramLink==='function';
  const query = new URLSearchParams(window.location.search);
  const browserLanguage = (navigator.language || 'ru').slice(0,2);
  const state = { language: texts[query.get('lang')] ? query.get('lang') : texts[browserLanguage] ? browserLanguage : 'ru', tab:'request', step:0, errors:{}, amount:500, draft:blank() };
  function blank() { return {type:'help',helpKind:'goods',category:'tour',name:'',city:'',story:'',need:'',amount:'',transfer:'',until:'',consent:false,title:'',description:'',address:'',contact:''}; }
  const t = key => texts[state.language][key];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
    shop:'M3 10h18M5 10v11h14V10M2 10l3-7h14l3 7M9 21v-7h6v7',
    shield:'m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Zm-4 9 3 3 5-6',
    photo:'M4 6h4l2-3h4l2 3h4v14H4V6Zm12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    arrow:'M5 12h14m-6-6 6 6-6 6',
    gift:'M3 8h18v4H3V8Zm2 4v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z',
    copy:'M8 8h12v13H8V8ZM4 16H2V2h12v2',
    alert:'m12 3 10 18H2L12 3Zm0 6v5m0 3h.01',
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"></path></svg>`;
  const content = document.getElementById('content');
  function toast(message) {
    const node = document.getElementById('status');node.textContent=message;node.hidden=false;
    clearTimeout(toast.timer);toast.timer=setTimeout(()=>{node.hidden=true;},7500);
  }
  const error = key => `<span class="field-error" id="error-${key}">${state.errors[key] ? esc(t(state.errors[key])) : ''}</span>`;
  function field(key, options={}) {
    const { type='text',label=key,hint,helper,area=false,choices } = options;
    const attrs=`id="field-${key}" name="${key}" data-field="${key}" autocomplete="off" aria-describedby="error-${key}${helper ? ' hint-'+key : ''}" ${state.errors[key] ? 'aria-invalid="true"' : ''}`;
    let input;
    if (choices) input=`<span class="select-wrap"><select ${attrs}>${choices.map(v=>`<option value="${v}" ${state.draft[key]===v ? 'selected' : ''}>${esc(t(v))}</option>`).join('')}</select></span>`;
    else if (area) input=`<textarea ${attrs} maxlength="${C.limits[key]}" rows="4" placeholder="${esc(t(hint))}">${esc(state.draft[key])}</textarea>`;
    else input=`<input ${attrs} type="${type}" value="${esc(state.draft[key])}" ${type==='date' ? `min="${C.todayISO()}"` : ''} ${type==='tel' ? 'inputmode="tel"' : key==='amount' ? 'inputmode="numeric" pattern="[0-9]*" maxlength="9"' : ''} ${C.limits[key] ? `maxlength="${C.limits[key]}"` : ''} ${hint ? `placeholder="${esc(t(hint))}"` : ''}>`;
    return `<label class="field"><span class="field-label">${esc(t(label))}</span>${input}${helper ? `<small id="hint-${key}">${esc(t(helper))}</small>` : ''}${error(key)}</label>`;
  }
  function stepper() {
    return `<ol class="steps" aria-label="${esc(t('preview'))}">${t('steps').map((label,i)=>`<li ${i===state.step ? 'aria-current="step"' : ''} class="${i<state.step?'done':''}">${i+1}. ${esc(label)}</li>`).join('')}</ol>`;
  }
  function actions(label='next') {
    return `<div class="actions">${state.step>0 ? `<button type="button" class="btn secondary" data-action="back">${esc(t('back'))}</button>` : ''}<button type="button" class="btn primary" data-action="next">${esc(t(label))}${icon('arrow')}</button></div>`;
  }
  function photoNote() { return `<div class="photo-note">${icon('photo')}<div><strong>${esc(t('photos'))}</strong>${esc(t('photosBody'))}</div></div>`; }
  function request() {
    const d=state.draft;
    if (state.step===0) return `<p class="eyebrow">${esc(t('eyebrow'))}</p><h1>${esc(t('requestTitle'))}</h1><p class="intro">${esc(t('requestIntro'))}</p>${stepper()}<div class="choices" role="radiogroup" aria-label="${esc(t('steps')[0])}">${['help','commercial'].map(kind=>`<label class="choice"><input type="radio" name="request-type" data-field="type" value="${kind}" ${d.type===kind?'checked':''}><span class="choice-icon">${icon(kind==='help'?'heart':'shop')}</span><span class="choice-copy"><strong>${esc(t(kind==='help'?'helpType':'commercialType'))}</strong><small>${esc(t(kind==='help'?'helpSub':'commercialSub'))}</small></span><span class="radio-dot" aria-hidden="true"></span></label>`).join('')}</div>${actions()}<p class="quiet-note">${icon('shield')}<span>${esc(t('moderation'))}</span></p>`;
    if (state.step===1) return `<h1>${esc(t(d.type==='help'?'detailsTitle':'commercialTitle'))}</h1><p class="intro">${esc(t('detailsIntro'))}</p>${stepper()}<form id="details-form" class="form-card" autocomplete="off" novalidate>${d.type==='help' ? field('name',{hint:'nameHint'})+field('city',{hint:'cityHint'})+field('story',{area:true,hint:'storyHint'})+field('helpKind',{choices:['goods','money','volunteer']})+field('need',{area:true,hint:'needHint'})+(d.helpKind==='money'?field('amount',{hint:'amountHint'})+field('transfer',{type:'tel',label:'transfer',hint:'transferHint',helper:'phoneHint'}):'') : field('category',{choices:['tour','learning','products','shop']})+field('title',{hint:'titleHint'})+field('description',{area:true,hint:'descriptionHint'})+field('address',{hint:'addressHint'})+field('contact',{hint:'contactHint'})}</form><p class="quiet-note">${icon('shield')}<span>${esc(t('sensitive'))}</span></p>${actions()}`;
    if (state.step===2) return `<h1>${esc(t('conditionsTitle'))}</h1><p class="intro">${esc(t(d.type==='help'?'conditionsIntro':'commercialConditions'))}</p>${stepper()}${d.type==='help' ? `<div class="form-card">${field('until',{type:'date'})}<label class="check"><input id="field-consent" data-field="consent" name="consent" type="checkbox" ${d.consent?'checked':''} aria-describedby="error-consent"><span>${esc(t('consent'))}</span></label>${error('consent')}</div><div class="notice">${icon('alert')}<p><strong>${esc(t('intermediary'))}</strong>${esc(t('intermediaryBody'))}</p></div>` : `<div class="form-card"><h2>${esc(t('commercialConditions'))}</h2><p class="intro">${esc(t('commercialConditionsBody'))}</p></div>`}${photoNote()}${actions('preview')}<p class="handoff-note">${esc(t('privacy'))}</p>`;
    const message=C.buildMessage(d,state.language,texts[state.language]), target=C.handoff(message,config);
    if(!canPrefill() && target.mode==='prefill')target.mode='copy';
    return `<p class="eyebrow">${esc(t('preview'))}</p><h1>${esc(t('previewTitle'))}</h1><p class="intro">${esc(t('previewIntro'))}</p>${stepper()}<pre class="preview" id="preview-text" tabindex="0">${esc(message)}</pre><button class="btn copy-action full" type="button" data-action="copy">${icon('copy')}${esc(t('copy'))}</button>${target.mode==='copy' ? `<div class="notice">${icon('copy')}<p>${esc(t('longLink'))}</p></div>` : target.mode==='tooLong'?`<p class="field-error">${esc(t('tooLong'))}</p>`:''}<div class="actions"><button type="button" class="btn secondary" data-action="back">${esc(t('back'))}</button><button type="button" class="btn primary" data-action="send" ${target.mode==='tooLong'?'disabled':''}>${esc(t(target.mode==='copy'?'openChat':'send'))}${icon('arrow')}</button></div><p class="handoff-note">${esc(t('handoff'))}</p><p class="handoff-note">@${esc(config.ownerUsername)}</p>`;
  }
  let bankOperation=0,bankBusy=false;
  function supportMethod(method) {
    const target=C.methodTarget(method),label=method.labelKey?t(method.labelKey):method.label;
    if(target?.type==='copy')return `<div class="bank-method"><strong>${esc(label)}</strong><span class="bank-phone" data-support-phone tabindex="0">${esc(target.value)}</span><div class="bank-actions">${(method.bankApps||[]).map(bank=>`<button type="button" class="btn primary full" data-bank-open="${esc(bank.id)}">${icon('copy')}<span>${esc(t(bank.id==='kaspi'?'copyOpenKaspi':'copyOpenHalyk'))}</span></button>`).join('')}</div><div id="bank-help" class="bank-help" role="status" aria-live="polite" hidden></div></div>`;
    return `<button type="button" class="method" data-method="${esc(method.id)}" ${!target?'disabled aria-disabled="true"':''}><strong>${esc(label)}</strong>${target?icon('arrow'):`<span>${esc(t('notReady'))}</span>`}</button>`;
  }
  function support() {
    return `<div class="support-hero">${icon('gift')}</div><p class="eyebrow">${esc(t('supportEyebrow'))}</p><h1>${esc(t('supportTitle'))}</h1><p class="intro">${esc(t('supportIntro'))}</p><h2>${esc(t('chooseAmount'))}</h2><div class="amounts" role="group" aria-label="${esc(t('chooseAmount'))}">${[...config.supportAmounts,'custom'].map(a=>`<button type="button" class="amount" data-amount="${a}" aria-pressed="${state.amount===a}">${a==='custom'?esc(t('custom')):new Intl.NumberFormat(state.language).format(a)+' ₸'}</button>`).join('')}</div><p class="support-amount-hint">${esc(t('supportAmountHint'))}</p>${state.amount==='custom'?`<label class="field"><span class="field-label">${esc(t('customAmount'))}</span><input id="custom-amount" inputmode="numeric" type="text" pattern="[0-9]*" maxlength="9" autocomplete="off" value="${esc(state.customAmount || '')}"><span id="custom-error" class="field-error"></span></label>`:''}<h2 class="section-gap">${esc(t('chooseMethod'))}</h2><div class="methods">${config.supportMethods.map(supportMethod).join('')}</div><div class="support-note">${config.supportMethods.every(m=>!C.methodTarget(m))?`<p>${esc(t('methodsUnavailable'))}</p>`:''}<p>${esc(t('voluntary'))}</p></div>`;
  }
  function syncBackButton() {
    if (!inTelegram || !sdk.BackButton) return;
    try { if (state.step>0 || state.tab==='support') sdk.BackButton.show(); else sdk.BackButton.hide(); } catch (_) { /* HTML navigation remains available. */ }
  }
  function render(focus=true) {
    bankOperation++;bankBusy=false;
    document.documentElement.lang=state.language;
    document.querySelectorAll('[data-t]').forEach(n=>{n.textContent=t(n.dataset.t)});
    document.getElementById('language').value=state.language;
    document.querySelectorAll('[data-tab]').forEach(b=>{const active=b.dataset.tab===state.tab;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});
    content.innerHTML=`<section id="panel-${state.tab}" role="tabpanel" aria-labelledby="tab-${state.tab}">${state.tab==='request'?request():support()}</section>`;
    syncBackButton();
    if (focus) { content.focus({preventScroll:true});window.scrollTo(0,0); }
  }
  function changeDraft(node) {
    const key=node.dataset.field;
    if (key==='type' && !node.checked) return;
    state.draft[key]=node.type==='checkbox'?node.checked:node.value;
    if (key!=='consent') {
      state.draft.consent=false;
      const consent=document.getElementById('field-consent');if(consent)consent.checked=false;
    }
    delete state.errors[key];
    const err=document.getElementById('error-'+key);if(err)err.textContent='';node.removeAttribute('aria-invalid');
    if (key==='type' || key==='helpKind') { render(false);document.getElementById('field-'+key)?.focus(); }
  }
  function goBack() {
    if(state.tab==='support'){state.tab='request';render();return;}
    if(state.step>0){state.step--;state.errors={};render();}
  }
  function next() {
    state.errors=C.validate(state.draft,state.step);
    if(Object.keys(state.errors).length){render(false);document.querySelector('[aria-invalid=true],#field-consent')?.focus();return;}
    state.step=Math.min(3,state.step+1);render();
  }
  async function copyText(value, phone=false) {
    try { if(!navigator.clipboard?.writeText)throw new Error('clipboard_unavailable');await navigator.clipboard.writeText(value);toast(t(phone?'phoneCopied':'copied'));return true; }
    catch (_) {
      const preview=phone?document.querySelector('[data-support-phone]'):document.getElementById('preview-text');if(preview){const range=document.createRange();range.selectNodeContents(preview);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);preview.focus();}
      toast(t(phone?'phoneCopyFailed':'copyFailed'));return false;
    }
  }
  function openURL(url,telegram) {
    if (inTelegram) {
      try { const method=telegram?'openTelegramLink':'openLink';if(typeof sdk[method]==='function'){sdk[method](url);return;} } catch (_) { /* Normal link fallback. */ }
    }
    const anchor=document.createElement('a');anchor.href=url;anchor.target='_blank';anchor.rel='noopener noreferrer';document.body.append(anchor);anchor.click();anchor.remove();
  }
  function send() {
    const errors=C.validate(state.draft);
    if(Object.keys(errors).length){state.errors=errors;state.step=Object.keys(C.validate(state.draft,1)).length?1:2;render();return;}
    const target=C.handoff(C.buildMessage(state.draft,state.language,texts[state.language]),config);
    if(!canPrefill() && target.mode==='prefill'){target.mode='copy';target.url=`https://t.me/${config.ownerUsername}`;}
    if(target.mode==='tooLong'){toast(t('tooLong'));return;}
    try {
      if(canPrefill() && target.mode==='prefill'){sdk.openTelegramLink(target.url);}else{openURL(target.url,true);}
      toast(t('chatOpened'));
    } catch (_) {toast(t('openFailed'));}
  }
  function bankInfo(id) {
    const method=config.supportMethods.find(m=>m.id==='bank-phone');
    const bank=method?.bankApps?.find(b=>b.id===id);
    return bank && C.methodTarget(method)?.type==='copy' ? {bank,phone:method.copyPhone} : null;
  }
  function bankNotice(bank,copied) {
    const node=document.getElementById('bank-help');if(!node)return;
    node.hidden=false;
    node.innerHTML=`<strong>${esc(t(copied?'phoneCopied':'phoneCopyFailed'))}</strong><p>${esc(t('bankFallbackIntro'))}</p><p>${esc(t('bankInstructions'))}</p>${copied&&C.bankLaunchURL(bank)?`<button type="button" class="btn secondary full" data-bank-retry="${esc(bank.id)}">${esc(t('bankRetry').replace('{bank}',bank.label))}</button>`:''}`;
  }
  async function copyAndOpenBank(id) {
    if(bankBusy)return;
    const info=bankInfo(id);if(!info)return;
    const operation=++bankOperation;bankBusy=true;
    document.querySelectorAll('[data-bank-open]').forEach(b=>{b.disabled=true;});
    try {
      const copied=await copyText(info.phone,true);
      if(operation!==bankOperation || state.tab!=='support')return;
      bankNotice(info.bank,copied);
      if(!copied)return; // Never launch on a denied/unknown clipboard result.
      const url=C.bankLaunchURL(info.bank);
      if(url){try{openURL(url,false);}catch(_){/* The honest manual fallback remains visible. */}}
    } finally {
      if(operation===bankOperation){bankBusy=false;document.querySelectorAll('[data-bank-open]').forEach(b=>{b.disabled=false;});}
    }
  }
  function retryBank(id) {
    const info=bankInfo(id),node=document.getElementById('bank-help');
    if(!info || !node || node.hidden || !node.querySelector('[data-bank-retry]'))return;
    const url=C.bankLaunchURL(info.bank);if(url){try{openURL(url,false);}catch(_){}}
  }
  function pay(id) {
    const method=config.supportMethods.find(m=>m.id===id),target=method&&C.methodTarget(method);
    if(!target)return;
    if(target.type==='copy'){copyText(target.value,true);return;}
    try {openURL(target.value,false);toast(t('paymentOpened'));} catch(_){toast(t('openFailed'));}
  }
  function setTheme() {
    const requested=query.get('theme'), system=window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme=inTelegram ? (sdk.colorScheme==='dark'?'dark':'light') : (requested==='dark'||requested==='light'?requested:(system?'dark':'light'));
    const root=document.documentElement;root.dataset.theme=theme;
    const keys=['--bg','--surface','--text','--muted','--accent','--on-accent','--tint','--line'];keys.forEach(k=>root.style.removeProperty(k));
    const params=inTelegram?sdk.themeParams||{}:{};
    const hex=value=>/^#[a-f0-9]{6}$/i.test(value||'');
    const pairs={'--bg':params.bg_color,'--surface':params.secondary_bg_color,'--text':params.text_color,'--muted':params.hint_color,'--accent':params.button_color,'--on-accent':params.button_text_color};
    for(const [key,value] of Object.entries(pairs)){if(hex(value))root.style.setProperty(key,value);}
    const css=getComputedStyle(root), get=k=>css.getPropertyValue(k).trim();
    // Keep custom Telegram themes readable even when hint/button colors are weak.
    if(C.contrast(get('--text'),get('--bg'))<4.5 || C.contrast(get('--text'),get('--surface'))<4.5){
      const candidates=['#101a17','#ffffff'];const best=candidates.sort((a,b)=>Math.min(C.contrast(b,get('--bg')),C.contrast(b,get('--surface')))-Math.min(C.contrast(a,get('--bg')),C.contrast(a,get('--surface'))))[0];root.style.setProperty('--text',best);
    }
    if(C.contrast(get('--muted'),get('--bg'))<4.5 || C.contrast(get('--muted'),get('--surface'))<4.5)root.style.setProperty('--muted',get('--text'));
    if(C.contrast(get('--accent'),get('--bg'))<3)root.style.setProperty('--accent',theme==='dark'?'#a4ddc8':'#006b5b');
    if(C.contrast(get('--on-accent'),get('--accent'))<4.5)root.style.setProperty('--on-accent',C.contrast('#ffffff',get('--accent'))>C.contrast('#101a17',get('--accent'))?'#ffffff':'#101a17');
    document.getElementById('brand-icon').src=`assets/icon-${theme}.png`;
    if(inTelegram){try{sdk.setHeaderColor?.('bg_color');sdk.setBackgroundColor?.(get('--bg'));}catch(_){}}
    safeArea();
  }
  function safeArea(){
    const inset=inTelegram?sdk.contentSafeAreaInset||{}:{};
    for(const side of ['top','bottom'])document.documentElement.style.setProperty('--tg-safe-'+side,Math.max(0,Math.min(160,Number(inset[side])||0))+'px');
  }
  document.getElementById('language').addEventListener('change',e=>{if(texts[e.target.value]){state.language=e.target.value;render(false);}});
  document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){state.tab=b.dataset.tab;render();}});
  document.querySelector('.tabs').addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();state.tab=(e.key==='Home'||e.key==='ArrowLeft')?'request':'support';render(false);document.getElementById('tab-'+state.tab).focus();}});
  content.addEventListener('submit',e=>{e.preventDefault();next();});
  content.addEventListener('input',e=>{if(e.target.dataset.field && !['radio','checkbox','select-one'].includes(e.target.type))changeDraft(e.target);if(e.target.id==='custom-amount')state.customAmount=e.target.value;});
  content.addEventListener('change',e=>{if(e.target.dataset.field && ['radio','checkbox','select-one'].includes(e.target.type))changeDraft(e.target);});
  content.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button || button.disabled)return;
    const action=button.dataset.action;
    if(action==='next')next();if(action==='back')goBack();if(action==='send')send();if(action==='copy')copyText(C.buildMessage(state.draft,state.language,texts[state.language]));
    if(button.dataset.amount){state.amount=button.dataset.amount==='custom'?'custom':Number(button.dataset.amount);render(false);if(state.amount==='custom')document.getElementById('custom-amount').focus();}
    if(button.dataset.bankOpen)void copyAndOpenBank(button.dataset.bankOpen);
    else if(button.dataset.bankRetry)retryBank(button.dataset.bankRetry);
    else if(button.dataset.method)pay(button.dataset.method);
  });
  function clearMemory(){bankOperation++;bankBusy=false;state.draft=blank();state.errors={};state.step=0;state.customAmount='';content.replaceChildren();}
  window.addEventListener('pagehide',clearMemory);
  window.addEventListener('pageshow',e=>{if(e.persisted){clearMemory();render(false);}});
  if(inTelegram){
    try{sdk.ready?.();sdk.expand?.();sdk.BackButton?.onClick(goBack);sdk.onEvent?.('themeChanged',setTheme);sdk.onEvent?.('safeAreaChanged',safeArea);sdk.onEvent?.('contentSafeAreaChanged',safeArea);}catch(_){/* The HTML form remains usable. */}
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(!inTelegram)setTheme();});
  setTheme();render(false);
})();
