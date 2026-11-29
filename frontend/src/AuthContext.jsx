import React, { createContext, useState, useContext, useEffect, useMemo } from 'react';
import { login as loginApi, getMe, revoquerSession } from './api';
import { EVENEMENT, changerModeSupport, modeSupportActif } from './support';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modeSupport, setModeSupport] = useState(modeSupportActif);

  // Recharge le profil (organisateur validé, nombre de tournois actifs) depuis l'API
  const rafraichirProfil = async () => {
    try {
      const { data } = await getMe();
      const profil = { username: data.username, ...data };
      localStorage.setItem('user', JSON.stringify(profil));
      setUser(profil);
      return profil;
    } catch {
      return null; // hors ligne ou session expirée : on garde ce qu'on a
    }
  };

  useEffect(() => {
    // Vérifier si un utilisateur est déjà connecté
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setUser(JSON.parse(savedUser));
      rafraichirProfil();
    }
    setLoading(false);

    // Déclenché par api.js quand la session a expiré et ne peut pas être rafraîchie
    const onLogout = () => {
      changerModeSupport(false);
      setUser(null);
    };
    const onSupport = () => setModeSupport(modeSupportActif());
    window.addEventListener('auth:logout', onLogout);
    window.addEventListener(EVENEMENT, onSupport);
    return () => {
      window.removeEventListener('auth:logout', onLogout);
      window.removeEventListener(EVENEMENT, onSupport);
    };
  }, []);

  const login = async (credentials) => {
    const response = await loginApi(credentials);
    const { access, refresh } = response.data;

    // Profil minimal, complété juste après par /users/me/
    const userData = { username: credentials.username };

    localStorage.setItem('token', access);
    localStorage.setItem('refresh', refresh);
    localStorage.setItem('user', JSON.stringify(userData));

    setUser(userData);
    await rafraichirProfil();
    return response.data;
  };

  const logout = () => {
    const refresh = localStorage.getItem('refresh');
    if (refresh) revoquerSession(refresh).catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('refresh');
    localStorage.removeItem('user');
    changerModeSupport(false);
    setUser(null);
  };

  // Le mode support ne vaut que pour un superuser : user.mode_support est lu par permissions.js
  const userAvecSupport = useMemo(
    () => (user ? { ...user, mode_support: Boolean(modeSupport && user.is_superuser) } : null),
    [user, modeSupport],
  );

  return (
    <AuthContext.Provider value={{ user: userAvecSupport, login, logout, loading, rafraichirProfil, changerModeSupport }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
