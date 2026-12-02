import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/**
 * Custom Hook para consumir el estado global de autenticación y sesión JWT.
 *
 * @returns {{
 *   user: Object|null,
 *   token: string|null,
 *   isAuthenticated: boolean,
 *   loading: boolean,
 *   login: (payload: { correo: string, password: string }) => Promise<{ token: string, cliente: Object }>,
 *   register: (payload: Object) => Promise<{ token: string, cliente: Object }>,
 *   logout: () => void,
 *   refreshProfile: () => Promise<Object|null>,
 *   updateProfile: (payload: Object) => Promise<Object>,
 *   changePassword: (payload: { password_actual: string, password_nueva: string }) => Promise<{ actualizado: boolean, message: string }>
 * }}
 */
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un <AuthProvider>');
  }

  return context;
};

export default useAuth;
