// Grayjay source for Amazon Prime Video - base skeleton.
//
// Scope of this file: only the source contract. All playback code lives in
// branches such as feat/playback-mvp.

const PLATFORM = "Prime Video";
const BASE_URL = "https://www.primevideo.com";

// Matches /detail/<ID> and /gp/video/detail/<ID> on primevideo.com or amazon.*
const CONTENT_DETAIL_REGEX =
  /^https:\/\/(?:www\.)?(?:primevideo\.com|amazon\.[a-z.]+)\/.*?(?:detail|gp\/video\/detail)\/([A-Z0-9]{10,})(?:[/?#].*)?$/i;

let config = {};

source.enable = function (conf, settings, saved_state) {
  config = conf;
};

source.disable = function () {};

source.saveState = function () {
  return "{}";
};

source.isContentDetailsUrl = function (url) {
  return CONTENT_DETAIL_REGEX.test(url);
};

source.getHome = function () {
  bridge.toast("Prime Video: home feed not implemented yet");
  return new ContentPager([], false);
};

source.search = function (query, type, order, filters, continuation) {
  return new ContentPager([], false);
};

source.getContentDetails = function (url) {
  throw new ScriptException(
    "Prime Video: playback is not implemented on main"
  );
};
