/* Owner-approved public contacts (tasks364/365). No tokens or card details. */
(function(root,factory){const data=factory();if(typeof module==='object'&&module.exports)module.exports=data;else root.MN_CONFIG=data;})(typeof window==='object'?window:globalThis,function(){return Object.freeze({
  channelUrl: 'https://t.me/mynamaz_kz',
  miniAppBotUsername: 'MyNamazAppBot',
  maxMessageCodePoints: 4096,
  maxDeepLinkLength: 6000,
  supportMethods: Object.freeze([
    Object.freeze({ id: 'paypal', label: 'PayPal', url: "https://paypal.me/azamatdos", copyPhone: null }),
    Object.freeze({ id: 'bank-phone', labelKey: 'bankTransfer', bankApps: Object.freeze([
      Object.freeze({ id: 'kaspi', label: 'Kaspi', openUrl: 'https://kaspi.kz/transfers' }),
      Object.freeze({ id: 'halyk', label: 'Halyk', openUrl: 'https://halyk.go.link/dzXxN' }),
    ]), url: null, copyPhone: "+7 778 796 64 10" }),
  ]),
});});
