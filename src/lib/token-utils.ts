
'use client';

const AUTH_TOKEN_KEY = 'laParrillaDeLeo_authToken';

/**
 * Guarda el token de autenticación en localStorage.
 * @param token El token JWT a guardar.
 */
export const setAuthToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
};

/**
 * Obtiene el token de autenticación de localStorage.
 * @returns El token JWT o null si no se encuentra.
 */
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  }
  return null;
};

/**
 * Elimina el token de autenticación de localStorage.
 */
export const removeAuthToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
};

/**
 * Decodifica un token JWT para extraer su payload sin verificar la firma.
 * Útil para obtener datos del usuario en el cliente.
 * NO usar para verificar la autenticidad del token, eso se hace en el backend.
 * @param token El token JWT.
 * @returns El payload decodificado o null si el token es inválido.
 */
export const decodeToken = (token: string): any | null => {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(function (c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join('')
    );

    const payload = JSON.parse(jsonPayload);
    
    // Verifica si el token ha expirado
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      console.warn("Token has expired.");
      return null;
    }

    return payload;
  } catch (error) {
    console.error("Failed to decode token:", error);
    return null;
  }
};
