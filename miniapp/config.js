/* Owner-approved public contacts (tasks364/365). No tokens or card details. */
window.MN_CONFIG = Object.freeze({
  ownerUsername: 'azamatdos',
  channelUrl: 'https://t.me/mynamaz_kz',
  miniAppBotUsername: 'MyNamazAppBot',
  maxMessageCodePoints: 4096,
  maxDeepLinkLength: 6000,
  supportAmounts: Object.freeze([500, 1000, 2500]),
  supportMethods: Object.freeze([
    Object.freeze({ id: 'paypal', label: 'PayPal', url: "https://paypal.me/azamatdos", copyPhone: null }),
    Object.freeze({ id: 'bank-phone', labelKey: 'bankTransfer', bankApps: Object.freeze([
      Object.freeze({ id: 'kaspi', label: 'Kaspi', openUrl: 'https://kaspi.kz/transfers' }),
      Object.freeze({ id: 'halyk', label: 'Halyk', openUrl: 'https://halyk.go.link/dzXxN' }),
    ]), url: null, copyPhone: "+7 778 796 64 10" }),
  ]),
});
