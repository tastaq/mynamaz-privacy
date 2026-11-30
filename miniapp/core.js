/* Pure validation/formatting. No storage, network, user identity or DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MN_CORE = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const limits = Object.freeze({ name:80,city:80,story:600,need:400,title:100,description:900,address:150,contact:120,phone:32,whatsapp:32 });
  const text = value => String(value ?? '').trim();
  const size = value => [...text(value)].length;
  const phone = value => /^\+?[\d ()-]+$/.test(text(value)) && /^[1-9]\d{9,14}$/.test(text(value).replace(/\D/g,''));
  const cardLike = value => /(?:^|\D)(?:\d[ -]?){16,19}(?:\D|$)/.test(text(value));
  function todayISO(now = new Date()) { return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; }
  function validDate(value, today) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value && value >= today;
  }
  function validate(d, step = 'all', today = todayISO()) {
    const errors = {};
    if (!['help','commercial'].includes(d.type)) return {type:'invalidType'};
    const details = step === 1 || step === 'all';
    const terms = step === 2 || step === 'all';
    if (details) {
      const fields = d.type === 'help' ? ['name','city','story','need'] : ['title','description','address','city'];
      for (const field of fields) {
        if (!text(d[field])) errors[field] = 'required';
        else if (size(d[field]) > limits[field]) errors[field] = 'tooMany';
        else if (cardLike(d[field])) errors[field] = 'noCards';
      }
      if (!phone(d.phone)) errors.phone = 'invalidPhone';
      if (text(d.whatsapp) && !phone(d.whatsapp)) errors.whatsapp = 'invalidPhone';
      if (d.type === 'help') {
        if (!['goods','money','volunteer'].includes(d.helpKind)) errors.helpKind = 'required';
        if (d.helpKind === 'money') {
          if (!/^\d{1,9}$/.test(text(d.amount)) || Number(d.amount) <= 0) errors.amount = 'invalidAmount';
          if (!phone(d.transfer)) errors.transfer = 'invalidPhone';
          else if (text(d.transfer).replace(/\D/g,'') !== text(d.phone).replace(/\D/g,'')) errors.transfer = 'sameRecipient';
        }
      } else if (!['tour','learning','products','shop'].includes(d.category)) errors.category = 'required';
    }
    if (terms && d.type === 'help') {
      if (!validDate(text(d.until), today)) errors.until = 'invalidDate';
      if (d.consent !== true) errors.consent = 'needConsent';
      if (d.helpKind === 'money' && d.contactConsent !== true) errors.contactConsent = 'needConsent';
    }
    return errors;
  }
  function buildMessage(d, language, strings) {
    const t = key => strings[key];
    const lines = [t('messageTitle'),`${t('messageLang')}: ${language.toUpperCase()}`,`${t('messageType')}: ${t(d.type === 'help' ? 'helpType' : 'commercialType')}`,''];
    const add = (key, value) => lines.push(`${t(key)}: ${text(value)}`);
    if (d.type === 'help') {
      add('name',d.name);add('city',d.city);add('story',d.story);add('helpKind',t(d.helpKind));add('need',d.need);
      if (d.helpKind === 'money') { add('amount',d.amount);add('transfer',d.transfer); }
      add('messageTerm',d.until);add('messageConsent',d.consent ? t('yes') : '—');
      lines.push('',t('intermediary')+'. '+t('intermediaryBody'));
    } else {
      add('category',t(d.category));add('title',d.title);add('description',d.description);add('address',d.address);add('city',d.city);
      lines.push('',t('commercialConditions')+'.');
    }
    add('phone',d.phone);if(text(d.whatsapp)) add('whatsapp',d.whatsapp);add('contactConsent',d.contactConsent === true ? t('yes') : t('contactsPrivate'));
    lines.push('',t('photosBody'),t('messageReview'));
    return lines.join('\n');
  }
  function handoff(message, config) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(config.miniAppBotUsername)) throw new Error('invalid_bot');
    const bare=botChatURL(config);
    return {mode:message.length>config.maxMessageCodePoints?'tooLong':'copy',url:bare};
  }
  function wireMessage(d, language, requestId) {
    // Explicitly sent by the user to AppBot. Never take identity from client input.
    const fields = d.type === 'help'
      ? ['name','city','story','need','helpKind','until','consent',...(d.helpKind === 'money' ? ['amount','transfer'] : [])]
      : ['category','title','description','address','city'];
    const payload = {schema:'mynamaz-miniapp-request-v2',language,type:d.type};
    for (const key of fields) payload[key] = d[key];
    payload.phone=text(d.phone);payload.whatsapp=text(d.whatsapp);payload.contactConsent=d.contactConsent===true;
    if(requestId!==undefined){if(!validRequestId(requestId))throw Error('invalid_request_id');payload.requestId=requestId;}
    return 'MYNAMAZ_REQUEST_V2\n'+JSON.stringify(payload);
  }
  function validRequestId(value){return typeof value==='string'&&/^(?=.*[a-f])[a-f0-9]{16}$/.test(value);}
  function requestId(bytes){if(!(bytes instanceof Uint8Array)||bytes.length!==8)throw Error('invalid_random');const value=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');if(!validRequestId(value))throw Error('retry_random');return value;}
  function botChatURL(config){if(config.miniAppBotUsername?.toLowerCase()!=='mynamazappbot')throw Error('wrong_bot');return 'https://t.me/MyNamazAppBot?start=ad';}
  function canSendData(sdk,launch){return launch==='keyboard'&&typeof sdk?.platform==='string'&&sdk.platform!=='unknown'&&typeof sdk?.sendData==='function'&&typeof sdk.initData==='string'&&sdk.initData==='';}
  function utf8Bytes(value){return new TextEncoder().encode(value).length;}
  function almatyParts(epoch){if(!Number.isFinite(epoch))throw Error('trusted_time_required');const d=new Date(epoch+5*3600000);return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes()};}
  function almatyISO(epoch){const p=almatyParts(epoch);return `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;}
  function almatyDate(epoch){const p=almatyParts(epoch);return `${String(p.day).padStart(2,'0')}.${String(p.month).padStart(2,'0')}.${p.year}`;}
  function almatyDateTime(epoch){const p=almatyParts(epoch);return almatyDate(epoch)+' '+String(p.hour).padStart(2,'0')+':'+String(p.minute).padStart(2,'0');}
  function almatyEndOfDay(day){if(!validDate(day,'0000-01-01'))throw Error('invalid_almaty_date');return Date.parse(day+'T23:59:59+05:00');}
  function reviewNotice(strings,ref,epoch){const h=almatyParts(epoch).hour;return strings[h>=8&&h<22?'receivedDay':'receivedNight'].replace('{n}',ref);}
  function serverEpoch(date,age,elapsed=0){if(typeof date!=='string'||!date.endsWith('GMT'))throw Error('server_date_missing');const n=Date.parse(date),a=age==null?0:Number(age);if(!Number.isFinite(n)||!Number.isFinite(a)||a<0||a>86400||!Number.isFinite(elapsed)||elapsed<0||elapsed>30000)throw Error('server_date_invalid');return n+a*1000+elapsed/2;}
  function methodTarget(method) {
    if (method.url) {
      try { const u = new URL(method.url); if (u.protocol === 'https:' && !u.username && !u.password) return {type:'link',value:u.href}; } catch (_) { /* Invalid config stays disabled. */ }
    }
    return phone(method.copyPhone) ? {type:'copy',value:text(method.copyPhone)} : null;
  }
  function bankLaunchURL(bank) {
    // Audited official public entry points; not a recipient/amount URL contract.
    const approved = { kaspi:'https://kaspi.kz/transfers', halyk:'https://halyk.go.link/dzXxN' };
    return bank && approved[bank.id] === bank.openUrl ? bank.openUrl : null;
  }
  function contrast(a,b) {
    const lum = hex => {
      let v = hex.replace('#','');
      if (/^[a-f0-9]{3}$/i.test(v)) v=[...v].map(c=>c+c).join('');
      if (!/^[a-f0-9]{6}$/i.test(v)) return 0;
      const c=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(x=>x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
      return .2126*c[0]+.7152*c[1]+.0722*c[2];
    };
    const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  }
  return Object.freeze({validRequestId,requestId,botChatURL,canSendData,utf8Bytes,almatyISO,almatyDate,almatyDateTime,almatyEndOfDay,reviewNotice,serverEpoch,limits,phone,cardLike,todayISO,validDate,validate,buildMessage,wireMessage,handoff,methodTarget,bankLaunchURL,contrast});
});
