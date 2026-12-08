import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  AUTH_TOKEN_STORAGE_KEY,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  registerUnauthorizedHandler,
} from '../services/apiClient';
import { authService } from '../services/authService';

/**
 * Contexto global de Autenticación para GL Hazlo Tuyo.
 */
export const AuthContext = createContext(null);

/**
 * AuthProvider Component
 * Administra sesión JWT persistente en localStorage (`gl_hazlo_tuyo_auth_token`),
 * sincroniza el perfil real y el estado de `descuento_bienvenida_usado` al montar,
 * y reacciona automáticamente ante respuestas 401 o cierre de sesión en otras pestañas.
 */
export const AuthProvider = ({ children }) => {
  const [token, setTokenState] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));

  const clearSessionState = useCallback(() => {
    clearAuthToken();
    setTokenState(null);
    setUser(null);
  }, []);

  /**
   * Sincroniza el perfil actualizado desde GET /api/auth/perfil
   * (incluyendo `descuento_bienvenida_usado` y `descuento_bienvenida_disponible`).
   */
  const refreshProfile = useCallback(async () => {
    const activeToken = getAuthToken();
    if (!activeToken) {
      setUser(null);
      setTokenState(null);
      return null;
    }

    try {
      const profile = await authService.getProfile();
      setUser(profile);
      return profile;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
        clearSessionState();
      }
      throw err;
    }
  }, [clearSessionState]);

  // Al montar la app, si existe token en localStorage, sincronizar perfil con GET /api/auth/perfil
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

      try {
        const profile = await authService.getProfile();
        if (isMounted) {
          setTokenState(storedToken);
          setUser(profile);
        }
      } catch (err) {
        if (isMounted) {
          // Si el token expiró, la cuenta fue suspendida o el usuario no existe, limpiar sesión segura
          if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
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
  }, [clearSessionState]);

  // Suscripción al manejador global de respuestas 401 en apiClient
  useEffect(() => {
    const unsubscribe = registerUnauthorizedHandler(() => {
      setTokenState(null);
      setUser(null);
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
      } else {
        setTokenState(e.newValue);
        authService
          .getProfile()
          .then((profile) => setUser(profile))
          .catch(() => clearSessionState());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [clearSessionState]);

  /**
   * Inicia sesión con correo y contraseña.
   */
  const login = useCallback(async (payload) => {
    const result = await authService.login(payload);
    const nextToken = result?.token || null;
    const nextUser = result?.cliente || null;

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

    if (nextToken) {
      setAuthToken(nextToken);
      setTokenState(nextToken);
    }
    setUser(nextUser);
    return result;
  }, []);

  /**
   * Cierra sesión limpiando token y usuario en memoria y localStorage.
   */
  const logout = useCallback(() => {
    clearSessionState();
  }, [clearSessionState]);

  /**
   * Actualiza los datos personales del cliente autenticado.
   */
  const updateProfile = useCallback(async (payload) => {
    const updatedUser = await authService.updateProfile(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  /**
   * Cambia la contraseña del cliente autenticado.
   */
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
