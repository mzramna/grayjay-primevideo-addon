// Grayjay source for Amazon Prime Video - base skeleton.
//
// Scope of this file: only the source contract. All playback code lives in
// branches such as feat/playback-mvp.

const PLATFORM = "Prime Video";
const BASE_URL = "https://www.primevideo.com";

// Aceita https/http, host primevideo.com ou amazon.<dominio listado>, e exige
// /detail/<ID> ou /gp/video/detail/<ID> logo apos o host (ID com 10+ caracteres).
const CONTENT_DETAIL_REGEX =
  /^https?:\/\/(?:www\.)?(?:primevideo\.com|amazon\.(?:com|com\.br|de|co\.uk|co\.jp))\/(?:gp\/video\/)?detail\/([A-Z0-9]{10,})(?:[/?#].*)?$/i;

// Estado persistido pelo Grayjay via saveState().
let local_state = { region: null, deviceId: null };

let config = {};

// Gate de plataforma, no padrao do plugin Crunchyroll.
// Android: sempre permitido. Desktop: so se o app anunciar a feature HLSWidevineSource.
// TODO: verificar se a feature correta para Dash+Widevine no desktop e essa; no Crunchyroll ha divergencia (HLS no gate, Dash na fonte).
// Formato real de bridge.buildPlatform / bridge.supportedFeatures (propriedade ou funcao)
// NAO CONFIRMADO: o plugin Crunchyroll le como propriedade; o contrato de pesquisa descreve
// como funcao. Aceitamos os dois. Confirmar no DevServer antes de fixar um formato.
// Falhas caem em "unknown" / false (gate fechado).
function readBridgeMember(member) {
  const v = bridge[member];
  if (typeof v === "function") return v.call(bridge);
  return v;
}

function detectBuildPlatform() {
  try {
    return readBridgeMember("buildPlatform");
  } catch (e) {
    return "unknown";
  }
}

function hasBridgeFeature(name) {
  try {
    const features = readBridgeMember("supportedFeatures");
    return Array.isArray(features) && features.indexOf(name) >= 0;
  } catch (e) {
    return false;
  }
}

function isPlatformSupported() {
  const platform = detectBuildPlatform();
  if (platform === "android") return true;
  if (platform === "desktop") return hasBridgeFeature("HLSWidevineSource");
  return false;
}

// UUID v4 sem dependencias. Identificador de aparelho, nao segredo.
function generateUUIDv4() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function restoreState(savedState) {
  const restored = { region: null, deviceId: null };
  try {
    const parsed = JSON.parse(savedState);
    if (parsed && typeof parsed === "object") {
      restored.region = typeof parsed.region === "string" ? parsed.region : null;
      restored.deviceId = typeof parsed.deviceId === "string" ? parsed.deviceId : null;
    }
  } catch (e) {
    // Estado ausente ou invalido: comeca do zero.
  }
  return restored;
}

// Traduz codigos de erro do PRS em excecoes do Grayjay.
// ATENCAO: os codigos vem das notas de pesquisa (E §3.1, `_prs_error`) e NAO FORAM VERIFICADOS
// com respostas reais. Validar com HAR sanitizado antes de usar.
// Funcao pura: devolve a excecao, quem chamar decide lancar.
function mapPrsError(code) {
  const c = String(code === undefined || code === null ? "" : code);
  // Sem direito nao e falta de login: sem codigo de sessao expirada mapeado por enquanto.
  if (c === "NotEntitled" || c === "NotOwned") {
    return new UnavailableException("Prime Video: esta conta não tem direito a este título.");
  }
  if (c === "Geo" || c === "Territory") {
    return new UnavailableException("Prime Video: titulo indisponivel na sua regiao.");
  }
  if (c === "Unavailable" || c === "NoAvailableStreams") {
    return new UnavailableException("Prime Video: titulo indisponivel no momento.");
  }
  return new ScriptException("Prime Video: erro do servico (" + c + ").");
}

source.enable = function (conf, settings, savedState) {
  if (!isPlatformSupported()) return;
  config = conf;
  local_state = restoreState(savedState);
  if (!local_state.deviceId) local_state.deviceId = generateUUIDv4();
};

source.disable = function () {};

source.saveState = function () {
  return JSON.stringify(local_state);
};

source.isContentDetailsUrl = function (url) {
  return CONTENT_DETAIL_REGEX.test(url);
};

source.getHome = function () {
  if (!isPlatformSupported()) {
    bridge.toast("Current platform is not supported yet.");
    return new ContentPager([], false);
  }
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
