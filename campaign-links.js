(function (root) {
  'use strict';

  var STORAGE_KEY = 'ff-campaign';
  var STORE_LINKS = {
    ios: 'https://apps.apple.com/de/app/forfuture/id6757244689',
    android: 'https://play.google.com/store/apps/details?id=com.forfuture',
  };

  /** Provider token from the App Store Connect campaign link (`pt=`). */
  var APPLE_PROVIDER_TOKEN = '128408917';

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  function clean(value) {
    if (typeof value !== 'string') return '';
    return value.trim().slice(0, 100);
  }

  function readParams(search) {
    var params = new URLSearchParams(search || '');
    var campaign = {};
    var found = false;
    UTM_KEYS.forEach(function (key) {
      var value = clean(params.get(key));
      if (value) {
        campaign[key] = value;
        found = true;
      }
    });
    return found ? campaign : null;
  }

  function readStored(storage) {
    if (!storage) return null;
    try {
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      var campaign = {};
      var found = false;
      UTM_KEYS.forEach(function (key) {
        var value = clean(parsed[key]);
        if (value) {
          campaign[key] = value;
          found = true;
        }
      });
      return found ? campaign : null;
    } catch (e) {
      return null;
    }
  }

  function writeStored(storage, campaign) {
    if (!storage || !campaign) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(campaign));
    } catch (e) {
      /* ignore quota / private mode */
    }
  }

  /** Apple campaign tokens are at most 30 characters. */
  function appleCampaignToken(campaign) {
    var raw = clean(
      (campaign && (campaign.utm_campaign || campaign.utm_content || campaign.utm_source)) || '',
    );
    var token = raw
      .replace(/[^A-Za-z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 30);
    return token;
  }

  function playReferrer(campaign) {
    if (!campaign) return '';
    var parts = [];
    UTM_KEYS.forEach(function (key) {
      if (campaign[key]) parts.push(key + '=' + campaign[key]);
    });
    return parts.join('&');
  }

  function storeUrl(store, campaign, providerToken) {
    var base = STORE_LINKS[store];
    if (!base || !campaign) return base || '';
    if (store === 'android') {
      var referrer = playReferrer(campaign);
      if (!referrer) return base;
      return base + '&referrer=' + encodeURIComponent(referrer);
    }
    if (store === 'ios') {
      var token = clean(providerToken);
      var ct = appleCampaignToken(campaign);
      if (!token || !ct) return base;
      return (
        base +
        '?pt=' +
        encodeURIComponent(token) +
        '&ct=' +
        encodeURIComponent(ct) +
        '&mt=8'
      );
    }
    return base;
  }

  function capture(search, storage) {
    var fromUrl = readParams(search);
    if (fromUrl) {
      writeStored(storage, fromUrl);
      return fromUrl;
    }
    return readStored(storage);
  }

  function analyticsParams(campaign) {
    var params = {};
    if (!campaign) return params;
    if (campaign.utm_source) params.campaign_source = campaign.utm_source;
    if (campaign.utm_medium) params.campaign_medium = campaign.utm_medium;
    if (campaign.utm_campaign) params.campaign_name = campaign.utm_campaign;
    if (campaign.utm_content) params.campaign_content = campaign.utm_content;
    return params;
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    STORE_LINKS: STORE_LINKS,
    APPLE_PROVIDER_TOKEN: APPLE_PROVIDER_TOKEN,
    readParams: readParams,
    capture: capture,
    storeUrl: storeUrl,
    appleCampaignToken: appleCampaignToken,
    analyticsParams: analyticsParams,
  };

  root.ForFutureCampaign = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : global);
