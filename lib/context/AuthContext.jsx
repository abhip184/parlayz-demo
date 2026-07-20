'use client';

import { createContext, useContext } from 'react';

export const AuthContext = createContext({
  user: null,
  profile: null,
  navigate: () => {},
  onProfileUpdate: () => {},
});

export function useAppAuth() {
  return useContext(AuthContext);
}
