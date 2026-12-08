import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  AUTH_TOKEN_STORAGE_KEY,
  SESSION_EXPIRED_DEFAULT_MESSAGE,
  setAuthFlashNotice,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  registerUnauthorizedHandler,
} from '../services/apiClient';
import { authService } from '../services/authService';
import { getJwtExpirationMs, isJwtExpired } from '../utils/jwt';

const MAX_TIMEOUT_MS = 2147483647; // Límite seguro de 32-bit para setTimeout (~24.8 días)

/**
 * Contexto global de Autenticación para GL Hazlo Tuyo.
 */
export const AuthContext = createContext(null);

/**
 * AuthProvider Component
 * Administra sesión JWT persistente en localStorage (`gl_hazlo_tuyo_auth_token`),
 * detecta proactivamente la expiración `exp` del token sin borrar jamás el carrito,
 * sincroniza el perfil real y el estado de `descuento_bienvenida_usado` al montar,
 * y reacciona limpiamente ante respuestas 401 (sesión vencida) o 403 (cuenta suspendida).
 */
export const AuthProvider = ({ children }) => {
  const [token, setTokenState] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [sessionNotice, setSessionNotice] = useState(null);

  const clearSessionState = useCallback(() => {
    clearAuthToken();
    setTokenState(null);
    setUser(null);
  }, []);

  const dismissSessionNotice = useCallback(() => {
    setSessionNotice(null);
    setAuthFlashNotice(null);
  }, []);

  const expireSessionCleanly = useCallback(
    (
      reason = 'expired',
      message = SESSION_EXPIRED_DEFAULT_MESSAGE
    ) => {
      const notice = { reason, message };
      clearSessionState();
      setSessionNotice(notice);
      setAuthFlashNotice(notice);
    },
    [clearSessionState]
  );

  /**
   * Sincroniza el perfil actualizado desde GET /api/auth/perfil.
   */
  const refreshProfile = useCallback(async () => {
    const activeToken = getAuthToken();
    if (!activeToken) {
      setUser(null);
      setTokenState(null);
      return null;
    }

    if (isJwtExpired(activeToken)) {
      expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
      return null;
    }

    try {
      const profile = await authService.getProfile();
      setUser(profile);
      return profile;
    } catch (err) {
      if (err?.status === 401) {
        expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
      } else if (err?.status === 403) {
        expireSessionCleanly('suspended', err?.message || 'Tu cuenta se encuentra suspendida.');
      } else if (err?.status === 404) {
        clearSessionState();
      }
      throw err;
    }
  }, [clearSessionState, expireSessionCleanly]);

  // Al montar la app, si existe token en localStorage, verificar expiración y sincronizar perfil
  useEffect(() => {
    let isMounted = true;

    const bootstrapSession = async () => {
      const storedToken = getAuthToken();
      if (!storedToken) {
        if (isMounted) {
          setUser(null);
          setTokenState(null);
          setLoading(false);
        }
        return;
      }

      // Detección proactiva sin gastar petición HTTP si el claim `exp` del JWT ya venció
      if (isJwtExpired(storedToken)) {
        if (isMounted) {
          expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await authService.getProfile();
        if (isMounted) {
          setTokenState(storedToken);
          setUser(profile);
        }
      } catch (err) {
        if (isMounted) {
          if (err?.status === 401) {
            expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
          } else if (err?.status === 403) {
            expireSessionCleanly(
              'suspended',
              err?.message || 'Tu cuenta se encuentra suspendida.'
            );
          } else if (err?.status === 404) {
            clearSessionState();
          } else {
            console.warn('[AuthContext] No fue posible verificar la sesión al iniciar:', err?.message);
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, [clearSessionState, expireSessionCleanly]);

  // Temporizador proactivo sobre el claim `exp` del token activo
  useEffect(() => {
    if (!token) return undefined;

    const expMs = getJwtExpirationMs(token);
    if (expMs === null) return undefined;

    const remainingMs = expMs - Date.now();
    if (remainingMs <= 0) {
      expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
      return undefined;
    }

    const delay = Math.min(remainingMs, MAX_TIMEOUT_MS);
    const timerId = setTimeout(() => {
      if (isJwtExpired(token, 0)) {
        expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
      }
    }, delay);

    return () => clearTimeout(timerId);
  }, [token, expireSessionCleanly]);

  // Suscripción al manejador global de respuestas 401 / 403 en apiClient
  useEffect(() => {
    const unsubscribe = registerUnauthorizedHandler((info) => {
      setTokenState(null);
      setUser(null);
      setSessionNotice({
        reason: info?.suspended || info?.reason === 'suspended' ? 'suspended' : 'expired',
        message: info?.message || SESSION_EXPIRED_DEFAULT_MESSAGE,
      });
    });
    return unsubscribe;
  }, []);

  // Sincronización de sesión entre pestañas mediante evento `storage`
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key !== AUTH_TOKEN_STORAGE_KEY) return;

      if (!e.newValue) {
        setTokenState(null);
        setUser(null);
      } else if (isJwtExpired(e.newValue)) {
        expireSessionCleanly('expired', SESSION_EXPIRED_DEFAULT_MESSAGE);
      } else {
        setTokenState(e.newValue);
        setSessionNotice(null);
        authService
          .getProfile()
          .then((profile) => setUser(profile))
          .catch(() => clearSessionState());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [clearSessionState, expireSessionCleanly]);

  /**
   * Inicia sesión con correo y contraseña.
   */
  const login = useCallback(async (payload) => {
    const result = await authService.login(payload);
    const nextToken = result?.token || null;
    const nextUser = result?.cliente || null;

    setSessionNotice(null);
    setAuthFlashNotice(null);

    if (nextToken) {
      setAuthToken(nextToken);
      setTokenState(nextToken);
    }
    setUser(nextUser);
    return result;
  }, []);

  /**
   * Registra una nueva cuenta de cliente e inicia sesión automáticamente.
   */
  const register = useCallback(async (payload) => {
    const result = await authService.register(payload);
    const nextToken = result?.token || null;
    const nextUser = result?.cliente || null;

    setSessionNotice(null);
    setAuthFlashNotice(null);

    if (nextToken) {
      setAuthToken(nextToken);
      setTokenState(nextToken);
    }
    setUser(nextUser);
    return result;
  }, []);

  /**
   * Cierra sesión voluntariamente limpiando token, usuario y avisos pendientes.
   */
  const logout = useCallback(() => {
    clearSessionState();
    setSessionNotice(null);
    setAuthFlashNotice(null);
  }, [clearSessionState]);

  const updateProfile = useCallback(async (payload) => {
    const updatedUser = await authService.updateProfile(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const changePassword = useCallback(async (payload) => {
    return authService.changePassword(payload);
  }, []);

  const isAuthenticated = Boolean(token && user);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      loading,
      sessionNotice,
      dismissSessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
      changePassword,
    }),
    [
      user,
      token,
      isAuthenticated,
      loading,
      sessionNotice,
      dismissSessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
