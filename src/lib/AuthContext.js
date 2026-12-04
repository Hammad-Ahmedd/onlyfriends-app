import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getProfile } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ session, children }) {
  const userId = session.user.id;
  const [profile, setProfile] = useState(null);

  const reloadProfile = useCallback(async () => {
    const p = await getProfile(userId);
    setProfile(p);
    return p;
  }, [userId]);

  useEffect(() => {
    reloadProfile();
  }, [reloadProfile]);

  return <Ctx.Provider value={{ session, userId, profile, reloadProfile }}>{children}</Ctx.Provider>;
}
