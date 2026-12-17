/* Pure validation/formatting. No storage, network, user identity or DOM. */
(function (root, factory) {
  const api = factory(typeof module==='object'&&module.exports?require('./tariffs.js'):root.MN_TARIFFS);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MN_CORE = api;
})(typeof window === 'object' ? window : globalThis, function (tariffs) {
  'use strict';
  if(!tariffs||tariffs.currency!=='KZT'||!tariffs.pricesKzt)throw Error('tariff_config_missing');
  const limits = Object.freeze({ name:80,city:80,story:600,need:400,title:100,description:900,address:150,contact:120,phone:32,whatsapp:32 });
  const text = value => String(value ?? '').trim();
  const size = value => [...text(value)].length;
  const phone = value => /^\+?[\d ()-]+$/.test(text(value)) && /^[1-9]\d{9,14}$/.test(text(value).replace(/\D/g,''));
  const cardLike = value => /(?:^|\D)(?:\d[ -]?){16,19}(?:\D|$)/.test(text(value));
  // 17.12 (D104): help requests — warn the author and flag the moderator; card numbers 16–19 digits stay blocked by validate().
  const paymentKinds=Object.freeze(['card','link','qr','iban']);
  const paymentTests=Object.freeze({card:/(?:^|[^\d])\d(?:[ -]?\d){12,18}(?![\d])/,link:/https?:\/\/|www\.|tg:\/\/|\bt\.me\b|\bbit\.ly\b|\b[a-z0-9-]+\.(?:kz|com|ru|me|org|net|link|ly|io|cc|app|page)\b(?:\/|\b)|\bpaypal\b|\bko-fi\b/i,qr:/(?:^|[^a-zа-яё])qr(?![a-zа-яё])|кьюар/i,iban:{test:v=>/\biban\b|(?:^|[^а-яё])ибан(?![а-яё])/i.test(v)||/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){12,30}\b/.test(v)}});
  function paymentFindings(value){const v=String(value??'');return paymentKinds.filter(k=>paymentTests[k].test(v));}
  function paymentWhat(labels,kinds){return kinds.map(k=>labels['payment_'+k]).join(', ');}
  function paymentScan(d){
    if(!d||d.type!=='help')return [];
    const out=[],push=(field,value)=>{const kinds=paymentFindings(value);if(kinds.length)out.push({field,kinds});};
    for(const f of ['name','city','story','need'])push(f,d[f]);
    if(d.translations&&typeof d.translations==='object')for(const [lang,v]of Object.entries(d.translations))if(v&&typeof v==='object')for(const f of ['title','description'])push('translation-'+lang+'-'+f,v[f]);
    return out;
  }
  function todayISO(now = new Date()) { return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; }
  function validDate(value, today) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value && value >= today;
  }
  const languages=Object.freeze(['ru','kk','en']);
  const languageNames=Object.freeze({ru:'Русский',kk:'Қазақша',en:'English'});
  function originalLanguage(d){return languages.includes(d.originalLanguage)?d.originalLanguage:languages.includes(d.language)?d.language:'ru';}
  function providedVersions(d){
    const source=originalLanguage(d),commercial=d.type==='commercial';
    const result={[source]:{title:text(commercial?d.title:d.need).slice(0,100),description:commercial?text(d.address)+'\n'+text(d.description):text(d.story)+'\n'+text(d.need)}};
    for(const lang of languages)if(lang!==source&&d.translations?.[lang]){const v=d.translations[lang];result[lang]={title:text(v.title),description:(commercial?text(d.address)+'\n':'')+text(v.description)};}
    return result;
  }
  function translationErrors(d){
    const errors={},source=originalLanguage(d);
    if(d.originalLanguage!==undefined&&d.originalLanguage!==null&&!languages.includes(d.originalLanguage))errors.originalLanguage='invalidTranslation';
    if(d.translations===undefined)return errors;
    if(!d.translations||typeof d.translations!=='object'||Array.isArray(d.translations)||Object.keys(d.translations).some(k=>!languages.includes(k)||k===source))return {...errors,translations:'invalidTranslation'};
    for(const [lang,v]of Object.entries(d.translations)){
      if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!=='description,title'){errors.translations='invalidTranslation';continue;}
      for(const field of ['title','description']){const key='translation-'+lang+'-'+field,value=v[field];if(typeof value!=='string'||!text(value))errors[key]='required';else if(size(value)>limits[field])errors[key]='tooMany';else if(cardLike(value))errors[key]='noCards';else if(field==='title'&&/[\r\n]/.test(value))errors[key]='invalidTranslation';}
    }
    return errors;
  }
  function publicationVersions(d){const versions=providedVersions(d),source=versions[originalLanguage(d)];return Object.fromEntries(languages.map(lang=>[lang,versions[lang]||source]));}
  const privateWarnings=Object.freeze({ru:'Частная просьба. Перевод напрямую получателю. MyNamaz не посредник; проверка не гарантирует достоверность просьбы.',kk:'Жеке өтініш. Аударым тікелей алушыға жасалады. MyNamaz делдал емес; тексеру өтініштің шынайылығына кепілдік бермейді.',en:'Private request. Transfer directly to the recipient. MyNamaz is not an intermediary; review does not guarantee that the appeal is genuine.'});
  function publicPost(d,options){
    const money=d.type==='help'&&d.helpKind==='money',commercial=d.type==='commercial',start=options.start??null,end=options.expiresAt;
    const stamp=t=>new Date(t).toISOString().replace('.000Z','Z'),digits=v=>String(v??'').replace(/\D/g,'');
    const type=commercial?{tour:'tour',learning:'learn',products:'product',shop:'service'}[d.category]:'help';
    const lines=[commercial?'#NAMAZ_AD':'#NAMAZ_HELP','TYPE='+type,'PRIORITY=0',...(start===null?['DAYS='+options.days]:['START='+stamp(start),'EXPIRES='+stamp(end)]),'STATUS='+(start===null?'pending':'active'),'CONTACT_TYPE='+(d.contactConsent?'phone':'none'),'CONTACT='+(d.contactConsent?'+'+digits(d.phone):''),'CONTACT_PUBLICATION_CONSENT='+d.contactConsent,...(d.contactConsent&&d.whatsapp?['CONTACT_WHATSAPP=+'+digits(d.whatsapp)]:[]),'REQUEST_REF='+options.ref,'ORGANIZER_ID='+options.organizerId,'CITY='+d.city];
    if(!commercial)lines.push('HELP_KIND='+({money:'personal_money',goods:'goods',volunteer:'volunteer'}[d.helpKind]));
    if(money)lines.push('REQUESTER_NAME='+d.name,'REQUESTER_CITY='+d.city,'REQUESTED_AMOUNT='+d.amount+' KZT','COLLECTION_UNTIL='+stamp(almatyEndOfDay(d.until)),'PUBLICATION_CONSENT=true','VERIFICATION=owner_checked');
    lines.push('AUDIENCE_LANGUAGES=ru,kk,en','ORIGINAL_LANGUAGE='+originalLanguage(d),'TEXT_LANGUAGES='+Object.keys(providedVersions(d)).join(','));
    for(const [lang,v]of Object.entries(publicationVersions(d))){lines.push('','['+lang.toUpperCase()+']',v.title,v.description);if(money)lines.push(privateWarnings[lang]);}
    return lines.join('\n')+'\n';
  }
  function publicationSize(d){const until=validDate(text(d.until),'0001-01-01')?d.until:'2099-12-31';return publicPost({...d,until},{start:0,expiresAt:0,days:30,organizerId:'0'.repeat(64),ref:'a'.repeat(16)}).length;}

  function validate(d, step = 'all', today = todayISO(), {allowLegacyCommercial=false,allowPastStart=false,ignoreTariff=false}={}) {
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
    if (terms && d.type === 'commercial' && !(allowLegacyCommercial && d.startDate === undefined && d.endDate === undefined)) {
      if (!validDate(text(d.startDate),allowPastStart?'0001-01-01':today)) errors.startDate='invalidDate';
      if (!validDate(text(d.endDate),today) || text(d.endDate)<text(d.startDate)) errors.endDate='invalidDateRange';
    }
    if(terms&&d.type==='commercial'&&!ignoreTariff&&!(allowLegacyCommercial&&d.durationDays===undefined)){
      try{const offer=tariffOffer(d.startDate,d.durationDays);if(d.endDate!==offer.endDate)errors.endDate='invalidDateRange';if(d.tariffKey!==undefined&&d.tariffKey!==tariffKey())errors.durationDays='tariffChanged';}catch(_){errors.durationDays='invalidDuration';}
    }
    if(details){Object.assign(errors,translationErrors(d));const required=d.type==='help'?['name','city','story','need']:['title','description','address','city'];if(!Object.keys(errors).length&&required.every(k=>text(d[k]))&&publicationSize(d)>4000)errors.publicationText='publicationTooLong';}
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
      add('category',t(d.category));add('title',d.title);add('description',d.description);add('address',d.address);add('city',d.city);add('startDate',d.startDate);add('endDate',d.endDate);lines.push(t('periodDays')+': '+periodDays(d.startDate,d.endDate));try{lines.push(t('placementPrice')+': '+formatPrice(tariffForPeriod(d).priceKzt,language));}catch(_){}
      lines.push('',t('commercialConditions')+'.');
    }
    lines.push('',t('originalLanguage')+': '+languageNames[originalLanguage({...d,language})]);
    for(const [lang,v]of Object.entries(providedVersions({...d,language})))if(lang!==originalLanguage({...d,language}))lines.push('','['+lang.toUpperCase()+']',v.title,v.description);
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
      : ['category','title','description','address','city','startDate','endDate',...(d.durationDays===undefined?[]:['durationDays'])];
    const payload = {schema:'mynamaz-miniapp-request-v2',language,type:d.type};
    for (const key of fields) payload[key] = d[key];
    if(d.type==='commercial'&&d.durationDays!==undefined)payload.tariffKey=tariffKey();
    if(d.originalLanguage)payload.originalLanguage=d.originalLanguage;
    if(d.translations&&Object.keys(d.translations).length)payload.translations=JSON.parse(JSON.stringify(d.translations));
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
  function tariffKey(){return JSON.stringify(tariffs.pricesKzt);}
  function tariffTerms(){return Object.keys(tariffs.pricesKzt).map(Number).sort((a,b)=>a-b);}
  function tariffOffer(startDate,durationDays){const days=Number(durationDays);if(String(days)!==String(durationDays)||!Object.hasOwn(tariffs.pricesKzt,days)||!Number.isSafeInteger(tariffs.pricesKzt[days])||tariffs.pricesKzt[days]<=0)throw Error('invalid_tariff');const start=almatyStartOfDay(startDate),endDate=almatyISO(start+(days-1)*86400000);if(!validDate(endDate,startDate))throw Error('invalid_tariff_date');return {startDate,endDate,days,priceKzt:tariffs.pricesKzt[days],tariffKey:tariffKey()};}
  function tariffForPeriod(period){const offer=tariffOffer(period.startDate,periodDays(period.startDate,period.endDate));if(offer.endDate!==period.endDate)throw Error('invalid_tariff_date');return offer;}
  function termLabel(strings,days){return days+' '+strings[days===1?'dayOne':days<5?'dayFew':'dayMany'];}
  function formatPrice(amount,language='ru'){return new Intl.NumberFormat(language,{useGrouping:true}).format(amount)+' ₸';}
  function formatPeriod(startDate,endDate,language='ru'){const start=almatyStartOfDay(startDate),end=almatyStartOfDay(endDate),a=almatyParts(start),b=almatyParts(end),sameMonth=a.year===b.year&&a.month===b.month;const options={day:'numeric',month:'long',timeZone:'Asia/Almaty',...(a.year!==b.year?{year:'numeric'}:{})};const format=new Intl.DateTimeFormat(language,options);if(startDate===endDate)return format.format(start);if(!sameMonth)return format.format(start)+' – '+format.format(end);const month=format.formatToParts(end).find(p=>p.type==='month').value;return language==='en'?month+' '+a.day+'–'+b.day:a.day+'–'+b.day+' '+month;}
  function tariffSummary(offer,language,strings){return termLabel(strings,offer.days)+', '+formatPeriod(offer.startDate,offer.endDate,language)+' — '+formatPrice(offer.priceKzt,language);}
  function almatyStartOfDay(day){if(!validDate(day,'0001-01-01'))throw Error('invalid_almaty_date');return Date.parse(day+'T00:00:00+05:00');}
  function periodDays(start,end){const days=(almatyStartOfDay(end)-almatyStartOfDay(start))/86400000+1;if(!Number.isSafeInteger(days)||days<1)throw Error('invalid_date_range');return days;}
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
  return Object.freeze({languages,languageNames,originalLanguage,providedVersions,publicationVersions,translationErrors,publicPost,publicationSize,tariffKey,tariffTerms,tariffOffer,tariffForPeriod,termLabel,formatPrice,formatPeriod,tariffSummary,validRequestId,requestId,botChatURL,canSendData,utf8Bytes,almatyStartOfDay,periodDays,almatyISO,almatyDate,almatyDateTime,almatyEndOfDay,reviewNotice,serverEpoch,limits,phone,cardLike,paymentKinds,paymentFindings,paymentScan,paymentWhat,todayISO,validDate,validate,buildMessage,wireMessage,handoff,methodTarget,bankLaunchURL,contrast});
});
