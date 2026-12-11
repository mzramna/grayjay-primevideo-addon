// Grayjay source for Amazon Prime Video - playback MVP.
//
// Scope: play one title from a /detail/<ASIN> link. The home feed and search
// stay empty until a catalog endpoint is confirmed.
//
// NOT TESTED in the Grayjay app. See docs/playback.md for the known risks.

const PLATFORM = "Prime Video";
const DOMAIN = "primevideo.com";
const CONFIG_URL =
  "https://atv-ps." + DOMAIN + "/cdp/usage/v2/GetAppStartupConfig";
const PLAYBACK_PATH = "/cdp/catalog/GetPlaybackResources";

const CONTENT_DETAIL_REGEX =
  /^https:\/\/(?:www\.)?(?:primevideo\.com|amazon\.[a-z.]+)\/.*?(?:detail|gp\/video\/detail)\/([A-Z0-9]{10,})(?:[/?#].*)?$/i;

// Device profile of the web player. A browser device usually gets SD/HD only.
const DEVICE_TYPE_BROWSER = "AOAGZA014O5RE";
const FALLBACK_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let config = {};
let local_state = {
  deviceId: randomId(),
  apiHost: "",
  marketplaceId: "",
};

// Desktop builds reject the default TLS fingerprint; use httpimp when present.
const http_client =
  bridge.buildPlatform === "desktop" && typeof httpimp !== "undefined"
    ? httpimp
    : http;

// ---------------------------------------------------------------- source API

source.enable = function (conf, settings, saved_state) {
  config = conf;
  if (saved_state) {
    try {
      const saved = JSON.parse(saved_state);
      local_state = { ...local_state, ...saved };
    } catch (e) {
      log("Prime Video: cannot read saved state: " + e);
    }
  }
};

source.disable = function () {};

source.saveState = function () {
  return JSON.stringify(local_state);
};

source.isContentDetailsUrl = function (url) {
  return CONTENT_DETAIL_REGEX.test(url);
};

source.getHome = function () {
  bridge.toast("Prime Video: open a /detail/ link to play a title");
  return new ContentPager([], false);
};

source.getContentDetails = function (url) {
  const asin = url.match(CONTENT_DETAIL_REGEX)?.[1];
  if (!asin) {
    throw new ScriptException("Invalid Prime Video URL: " + url);
  }

  if (!bridge.isLoggedIn()) {
    throw new LoginRequiredException(
      "Log in with a Prime Video account to watch this title"
    );
  }

  const endpoint = getEndpoint();
  const playback = requestPlayback(endpoint, asin, {
    desiredResources:
      "PlaybackUrls,SubtitleUrls,ForcedNarratives,TransitionTimecodes",
  });

  const manifest = readManifest(playback);
  if (!manifest) {
    throw new UnavailableException(
      "This title has no DASH manifest for this account"
    );
  }
  if (manifest.drm !== "CENC" || manifest.streamingTechnology !== "DASH") {
    throw new ScriptException(
      "Unexpected stream: " + manifest.drm + "/" + manifest.streamingTechnology
    );
  }

  const licenseUri = playbackUrl(endpoint, asin, "Widevine2License");
  const title = playback.catalogMetadata?.title ?? asin;

  return new PlatformVideoDetails({
    id: new PlatformID(PLATFORM, asin, config.id),
    name: title,
    thumbnails: new Thumbnails([]),
    author: new PlatformAuthorLink(
      new PlatformID(PLATFORM, "Amazon", config.id),
      "Prime Video",
      "https://www.primevideo.com/"
    ),
    datetime: 0,
    url,
    duration: 0,
    isLive: false,
    shareUrl: url,
    description: "",
    video: new VideoSourceDescriptor([
      new DashWidevineSource({
        name: "Prime Video",
        duration: 0,
        url: manifest.url,
        priority: true,
        requestModifier: { headers: getHeaders() },
        licenseUri,
        getLicenseRequestExecutor: () => ({
          executeRequest: (licenseUrl, _headers, _method, data) => {
            if (!data) {
              throw new ScriptException("Missing license challenge");
            }
            const body =
              "widevine2Challenge=" +
              encodeURIComponent(utility.toBase64(data)) +
              "&includeHdcpTestKeyInLicense=true";
            const response = http_client.POST(
              licenseUrl,
              body,
              {
                ...getHeaders(),
                "Content-Type": "application/x-www-form-urlencoded",
              },
              true,
              true
            );
            if (!response.isOk || !response.body) {
              throw new ScriptException(
                "License request failed: " + response.code
              );
            }
            return response.body;
          },
        }),
      }),
    ]),
  });
};

// ---------------------------------------------------------------- playback

function getEndpoint() {
  if (local_state.apiHost && local_state.marketplaceId) {
    return {
      apiHost: local_state.apiHost,
      marketplaceId: local_state.marketplaceId,
    };
  }

  const response = http_client.GET(
    CONFIG_URL + "?" + buildQuery(baseRequest()),
    getHeaders(),
    true
  );
  if (!response.isOk) {
    throw new ScriptException("Startup config failed: " + response.code);
  }

  const data = JSON.parse(response.body);
  const website = String(data.territoryConfig?.defaultVideoWebsite ?? "")
    .replace(/^https:\/\//, "")
    .replace(/^www\./, "");
  const region = String(data.customerConfig?.homeRegion ?? "").toLowerCase();
  const suffix = region === "na" ? "" : "-" + region;
  const marketplaceId = data.customerConfig?.marketplaceId;

  if (!marketplaceId) {
    throw new ScriptException("Startup config has no marketplaceId");
  }

  local_state.apiHost = "atv-ps" + suffix + "." + (website || DOMAIN);
  local_state.marketplaceId = marketplaceId;
  return { apiHost: local_state.apiHost, marketplaceId };
}

function requestPlayback(endpoint, asin, extra) {
  return jsonGet(playbackUrl(endpoint, asin, extra.desiredResources));
}

function playbackUrl(endpoint, asin, desiredResources) {
  const query = buildQuery({
    ...playbackRequest(),
    asin,
    marketplaceID: endpoint.marketplaceId,
    videoMaterialType: "Feature",
    desiredResources,
  });
  return "https://" + endpoint.apiHost + PLAYBACK_PATH + "?" + query;
}

function readManifest(playback) {
  const error = playback.error ?? playback.errorsByResource?.PlaybackUrls;
  if (error) {
    throw new ScriptException(
      "Playback error: " + (error.errorCode ?? "") + " " + (error.message ?? "")
    );
  }

  const sets = playback.playbackUrls?.urlSets;
  if (!sets) {
    return null;
  }
  const set = sets[playback.playbackUrls.defaultUrlSetId];
  return set?.urls?.manifest ?? null;
}

function baseRequest() {
  return {
    deviceID: local_state.deviceId,
    deviceTypeId: DEVICE_TYPE_BROWSER,
    format: "json",
    version: "1",
    firmware: "1",
  };
}

function playbackRequest() {
  return {
    ...baseRequest(),
    audioTrackId: "all",
    consumptionType: "Streaming",
    deviceDrmOverride: "CENC",
    deviceProtocolOverride: "Https",
    deviceStreamingTechnologyOverride: "DASH",
    deviceVideoCodecOverride: "H264",
    deviceVideoQualityOverride: "HD",
    deviceBitrateAdaptationsOverride: "CVBR,CBR",
    languageFeature: "MLFv2",
    resourceUsage: "ImmediateConsumption",
    subtitleFormat: "TTMLv2",
    supportedDRMKeyScheme: "DUAL_KEY",
  };
}

// --------------------------------------------------------------------- utils

function getHeaders() {
  return {
    "User-Agent":
      config.authentication?.userAgent ?? FALLBACK_USER_AGENT,
  };
}

function jsonGet(url) {
  const response = http_client.GET(url, getHeaders(), true);
  if (response.code === 401 || response.code === 403) {
    throw new LoginRequiredException("Prime Video session is not valid");
  }
  if (!response.isOk) {
    throw new ScriptException("Request failed: " + response.code);
  }
  return JSON.parse(response.body);
}

function buildQuery(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(
      ([key, value]) =>
        encodeURIComponent(key) + "=" + encodeURIComponent(value)
    )
    .join("&");
}

function randomId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
