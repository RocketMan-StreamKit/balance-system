import {
  ADDON_ID,
  BALANCE_SOCKET_NAMESPACE,
  BALANCE_SOCKET_PATH,
} from '../constants';
import type { BalanceSpendCommand, BalanceSyncPayload } from '../types';
import { resolveBalanceCurrency } from '../balance/currency';
import { loadParams, saveParams } from '../balance/store';
import { getBroadcasterProfile } from '../twitch/api';
import { buildSyncCatalog } from '../triggers/catalog';
import { executeSpendCommand } from '../triggers/dispatch';
import { buildApiUrl, resolveApiBaseUrl } from './urls';
import {
  BalanceSocketClient,
  type BalanceSocketReconnectContext,
} from './socket';
import { parseRegisterResponse, resolveLicenseAuth } from './register';

let socketClient: BalanceSocketClient | null = null;

const buildSocketAuth = (params: {
  session_token: string;
  license_id: string;
}) => ({
  sessionToken: params.session_token,
  licenseId: params.license_id,
  addonId: ADDON_ID,
});

/** `Error.name` used when the Twitch addon cannot provide the broadcaster profile. */
const TWITCH_UNAVAILABLE_ERROR = 'TwitchUnavailableError';

/** Localized status-bar reasons shown while the socket reconnects, keyed by the reconnect reason. */
const RECONNECT_MESSAGES: Record<
  string,
  { en: string; ru: string; uk: string }
> = {
  auth_rejected: {
    en: 'Balance server rejected the session. Registering again…',
    ru: 'Сервер баланса отклонил сессию. Повторная регистрация…',
    uk: 'Сервер балансу відхилив сесію. Повторна реєстрація…',
  },
  connect_error: {
    en: 'Could not reach the balance server. Check your network; retrying…',
    ru: 'Не удалось связаться с сервером баланса. Проверьте сеть; повторяем…',
    uk: "Не вдалося зв'язатися із сервером балансу. Перевірте мережу; повторюємо…",
  },
  transport: {
    en: 'Connection to the balance server was lost. Reconnecting…',
    ru: 'Соединение с сервером баланса потеряно. Переподключение…',
    uk: "З'єднання із сервером балансу втрачено. Перепідключення…",
  },
};

/**
 * Refreshes socket auth from persisted params and re-registers when the session is invalid.
 * @param context Reconnect context from the socket client.
 */
const prepareSocketReconnect = async (
  context: BalanceSocketReconnectContext
) => {
  status.Update({
    current: 'connecting',
    message: RECONNECT_MESSAGES[context.reason] ?? RECONNECT_MESSAGES.transport,
  });

  const params = await loadParams();
  socketClient?.updateAuth(buildSocketAuth(params));

  if (context.reason === 'auth_rejected') {
    await registerBackendSession();
    const refreshed = await loadParams();
    socketClient?.updateAuth(buildSocketAuth(refreshed));
    return;
  }

  if (context.reason === 'connect_error' || context.reason === 'transport') {
    return;
  }
};

/**
 * Syncs state after namespace connect; re-registers when the server lost the session.
 */
const handleNamespaceConnected = async () => {
  status.Update({
    current: 'online',
    message: {
      en: 'Balance server connected',
      ru: 'Сервер баланса подключён',
      uk: 'Сервер балансу підключено',
    },
  });

  const sync = await syncStateToBackend();
  if (sync.success) {
    return;
  }

  if (sync.code === 'session_invalid' || sync.code === 'session_expired') {
    await registerBackendSession();
    const refreshed = await loadParams();
    socketClient?.updateAuth(buildSocketAuth(refreshed));
    await syncStateToBackend();
  }
};

/**
 * Builds the payload sent to the balance backend.
 * @example const payload = await buildSyncPayload();
 */
export const buildSyncPayload =
  async (): Promise<BalanceSyncPayload | null> => {
    const params = await loadParams();
    const streamer = await getBroadcasterProfile();
    if (!streamer) {
      return null;
    }

    const currencyCode = await resolveBalanceCurrency();
    const catalog = await buildSyncCatalog(params);

    return {
      licenseId: params.license_id,
      sessionToken: params.session_token,
      streamer: {
        displayName: streamer.displayName,
        avatar: streamer.avatar,
        login: streamer.login,
      },
      currency: String(currencyCode),
      viewers: params.viewers.map(
        (viewer: {
          twitchId: string;
          login: string;
          displayName: string;
          balance: number;
        }) => ({
          twitchId: viewer.twitchId,
          login: viewer.login,
          displayName: viewer.displayName,
          balance: viewer.balance,
        })
      ),
      addons: catalog.addons,
      sounds: catalog.sounds,
      categories: catalog.categories,
      allowSpendMessage: params.allow_spend_message,
    };
  };

/**
 * Registers the addon session on the balance backend.
 * @returns Registration result with session token and viewer page URL.
 */
export const registerBackendSession = async () => {
  const params = await loadParams();
  const streamer = await getBroadcasterProfile({ force: true });
  if (!streamer) {
    const message = {
      en: 'Twitch broadcaster profile is unavailable. Enable the Twitch addon and authorize your account.',
      ru: 'Профиль стримера Twitch недоступен. Включите аддон Twitch и авторизуйте аккаунт.',
      uk: 'Профіль стрімера Twitch недоступний. Увімкніть аддон Twitch і авторизуйте акаунт.',
    };
    const error = new Error(message[LANG.current] ?? message.en);
    error.name = TWITCH_UNAVAILABLE_ERROR;
    throw error;
  }

  const url = await buildApiUrl('/register', params);
  const licenseAuth = resolveLicenseAuth();
  const body = {
    ...licenseAuth,
    streamer,
  };

  console.log('[balance] register →', url);

  const response = await network.request.post(url, body);
  const parsed = parseRegisterResponse(url, response);

  await saveParams({
    session_token: parsed.sessionToken,
    license_id: parsed.licenseId ?? params.license_id,
    viewer_page_url: parsed.viewerPageUrl ?? params.viewer_page_url,
  });

  return parsed;
};

/**
 * Pushes the current balance state to the backend (in-memory store on server).
 */
export const syncStateToBackend = async () => {
  const payload = await buildSyncPayload();
  if (!payload?.sessionToken) {
    return { success: false as const, message: 'Not registered' };
  }

  const url = await buildApiUrl('/sync');
  const response = await network.request.post(url, payload);
  const parsed = JSON.parse(response) as {
    success?: boolean;
    message?: string;
    code?: string;
  };
  return parsed.success
    ? { success: true as const }
    : {
        success: false as const,
        message: parsed.message,
        code: parsed.code,
      };
};

/**
 * Connects Socket.IO to receive spend commands from viewers.
 */
export const connectBalanceSocket = async () => {
  const params = await loadParams();
  if (!params.session_token) {
    await registerBackendSession();
  }

  const refreshed = await loadParams();
  const host = await resolveApiBaseUrl(refreshed);
  socketClient?.destroy();

  socketClient = new BalanceSocketClient(
    host,
    BALANCE_SOCKET_PATH,
    BALANCE_SOCKET_NAMESPACE,
    buildSocketAuth(refreshed)
  );

  socketClient.setReconnectHook(async context => {
    await prepareSocketReconnect(context);
  });

  socketClient.setNamespaceConnectedHook(async () => {
    await handleNamespaceConnected();
  });

  socketClient.onEvent(async (event, payload) => {
    if (event !== 'balance:spend') {
      return;
    }

    const command = payload as BalanceSpendCommand;
    const result = await executeSpendCommand(command);
    socketClient?.emit('balance:spend-result', {
      requestId: command.requestId,
      ...result,
    });

    if (result.success) {
      await syncStateToBackend();
    }
  });

  await socketClient.connect();
};

/** Tears down backend socket connection. */
export const disconnectBalanceSocket = () => {
  socketClient?.destroy();
  socketClient = null;
};

/**
 * Full startup: register, sync state, open socket.
 */
export const startBackendConnection = async () => {
  try {
    status.Update({
      current: 'connecting',
      message: {
        en: 'Connecting to balance server…',
        ru: 'Подключение к серверу баланса…',
        uk: 'Підключення до сервера балансу…',
      },
    });

    await registerBackendSession();
    await syncStateToBackend();
    await connectBalanceSocket();
  } catch (error) {
    const fallback = {
      en: 'Backend registration failed',
      ru: 'Ошибка регистрации на сервере',
      uk: 'Помилка реєстрації на сервері',
    };
    const message =
      error instanceof Error
        ? error.message
        : (fallback[LANG.current] ?? fallback.en);
    console.error('[balance] backend connection failed:', message, error);
    const isTwitchUnavailable =
      error instanceof Error && error.name === TWITCH_UNAVAILABLE_ERROR;
    status.Update({
      current: 'error',
      message: isTwitchUnavailable
        ? {
            en: 'Twitch is not authorized. Enable the Twitch addon and log in',
            ru: 'Twitch не авторизован. Включите аддон Twitch и войдите в аккаунт',
            uk: 'Twitch не авторизовано. Увімкніть аддон Twitch і увійдіть в акаунт',
          }
        : {
            en: 'Could not connect to the balance server. Check your network or reload the addon',
            ru: 'Не удалось подключиться к серверу баланса. Проверьте сеть или перезагрузите аддон',
            uk: 'Не вдалося підключитися до сервера балансу. Перевірте мережу або перезавантажте аддон',
          },
    });

    notify.Send({
      id: `${data.id}_backend_error`,
      type: 'error',
      title: {
        en: 'Balance server',
        ru: 'Сервер баланса',
        uk: 'Сервер балансу',
      },
      message: {
        en: message,
        ru: message,
        uk: message,
      },
    });
  }
};

/**
 * Resync after local balance changes.
 */
export const resyncBackend = async () => {
  const result = await syncStateToBackend();
  if (!result.success) {
    console.warn('[balance] resync failed:', result.message);
  }
};
