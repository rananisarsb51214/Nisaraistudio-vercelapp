'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../lib/firebase';

export const YOUTUBE_UPLOAD_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
] as const;

// In-memory only: never persisted to localStorage or sessionStorage
let cachedYouTubeAccessToken: string | null = null;

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  youtubeAccessToken: string | null;
  connectYouTubeUpload: () => Promise<{ user: User; accessToken: string }>;
  clearYouTubeAccessToken: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  youtubeAccessToken: null,
  connectYouTubeUpload: async () => {
    throw new Error('AuthProvider not mounted');
  },
  clearYouTubeAccessToken: () => {},
});

export function getYouTubeAccessToken(): string | null {
  return cachedYouTubeAccessToken;
}

export function clearYouTubeAccessToken(): void {
  cachedYouTubeAccessToken = null;
}

export async function connectYouTubeUpload(): Promise<{ user: User; accessToken: string }> {
  const provider = new GoogleAuthProvider();
  for (const scope of YOUTUBE_UPLOAD_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'consent select_account' });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Failed to retrieve Google access token with YouTube upload permission.');
  }

  cachedYouTubeAccessToken = credential.accessToken;
  return { user: result.user, accessToken: credential.accessToken };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [youtubeAccessToken, setYoutubeAccessToken] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        cachedYouTubeAccessToken = null;
        setYoutubeAccessToken(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleConnectYouTubeUpload = useCallback(async () => {
    const res = await connectYouTubeUpload();
    setUser(res.user);
    setYoutubeAccessToken(res.accessToken);
    return res;
  }, []);

  const handleClearYouTubeToken = useCallback(() => {
    clearYouTubeAccessToken();
    setYoutubeAccessToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        youtubeAccessToken,
        connectYouTubeUpload: handleConnectYouTubeUpload,
        clearYouTubeAccessToken: handleClearYouTubeToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}
