import {
  createContext,
  use,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { useSQLiteContext } from 'expo-sqlite';

import {
  cerrarSesion,
  obtenerSesion,
  type Usuario,
  type ResultadoAutenticacion,
} from '@/db/auth';

const CLAVE_TOKEN = 'ecoreporte.session.token';

type SessionContextValue = {
  usuario: Usuario | null;
  cargando: boolean;
  establecerSesion: (resultado: ResultadoAutenticacion) => Promise<void>;
  cerrarSesionActual: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const db = useSQLiteContext();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    async function restaurarSesion() {
      try {
        const guardado =
          Platform.OS === 'web'
            ? await AsyncStorage.getItem(CLAVE_TOKEN)
            : await SecureStore.getItemAsync(CLAVE_TOKEN);

        if (guardado) {
          const usuarioGuardado = await obtenerSesion(db, guardado);
          if (!usuarioGuardado) {
            await eliminarToken();
          } else if (activo) {
            setToken(guardado);
            setUsuario(usuarioGuardado);
          }
        }
      } catch (error) {
        console.error('No se pudo restaurar la sesión.', error);
      } finally {
        if (activo) setCargando(false);
      }
    }

    async function eliminarToken() {
      if (Platform.OS === 'web') {
        await AsyncStorage.removeItem(CLAVE_TOKEN);
      } else {
        await SecureStore.deleteItemAsync(CLAVE_TOKEN);
      }
      if (activo) {
        setToken(null);
        setUsuario(null);
      }
    }

    void restaurarSesion();
    return () => {
      activo = false;
    };
  }, [db]);

  async function establecerSesion(resultado: ResultadoAutenticacion) {
    if (!resultado.ok) return;

    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(CLAVE_TOKEN, resultado.token);
    } else {
      await SecureStore.setItemAsync(CLAVE_TOKEN, resultado.token);
    }
    setToken(resultado.token);
    setUsuario(resultado.usuario);
  }

  async function cerrarSesionActual() {
    if (token) {
      await cerrarSesion(db, token);
    }
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(CLAVE_TOKEN);
    } else {
      await SecureStore.deleteItemAsync(CLAVE_TOKEN);
    }
    setToken(null);
    setUsuario(null);
  }

  return (
    <SessionContext.Provider
      value={{ usuario, cargando, establecerSesion, cerrarSesionActual }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const contexto = use(SessionContext);
  if (!contexto) {
    throw new Error('useSession debe usarse dentro de SessionProvider.');
  }
  return contexto;
}
