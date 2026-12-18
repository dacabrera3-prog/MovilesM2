import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapaReportes } from '@/components/MapaReportes';
import { Colores } from '@/constants/colores';
import { useSession } from '@/auth/SessionProvider';
import { listarReportes, type Reporte } from '@/db/reportes';
import {
  listarReportesPublicos,
  mensajeDeError,
  type ReportePublico,
} from '@/services/reportesNube';

type EstadoNube =
  | { tipo: 'cargando' }
  | { tipo: 'listo' }
  | { tipo: 'error'; mensaje: string };

type EstadoLocal = 'cargando' | 'listo' | 'error';

export default function MapaScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSession();
  const [mios, setMios] = useState<Reporte[]>([]);
  const [comunidad, setComunidad] = useState<ReportePublico[]>([]);
  const [estadoLocal, setEstadoLocal] = useState<EstadoLocal>('cargando');
  const [estadoNube, setEstadoNube] = useState<EstadoNube>({ tipo: 'cargando' });
  const enfocado = useRef(false);
  const solicitud = useRef(0);

  const cargar = useCallback(async () => {
    if (!enfocado.current) return;
    const idSolicitud = ++solicitud.current;
    const puedeActualizar = () =>
      enfocado.current && idSolicitud === solicitud.current;
    let todos: Reporte[] = [];

    try {
      if (usuario) {
        todos = await listarReportes(db, usuario.id);
      }
      if (!puedeActualizar()) return;

      setMios(todos.filter((reporte) => reporte.latitud != null && reporte.longitud != null));
      setEstadoLocal('listo');
    } catch (error) {
      console.error('No se pudieron cargar tus reportes para el mapa.', error);
      if (!puedeActualizar()) return;
      setEstadoLocal('error');
    }

    if (!puedeActualizar()) return;
    setEstadoNube({ tipo: 'cargando' });

    try {
      const publicos = await listarReportesPublicos();
      if (!puedeActualizar()) return;

      const misIdsRemotos = new Set(
        todos.flatMap((reporte) => (reporte.remoto_id == null ? [] : [reporte.remoto_id]))
      );
      setComunidad(publicos.filter((reporte) => !misIdsRemotos.has(reporte.id)));
      setEstadoNube({ tipo: 'listo' });
    } catch (error) {
      if (!puedeActualizar()) return;
      setEstadoNube({ tipo: 'error', mensaje: mensajeDeError(error) });
    }
  }, [db, usuario]);

  useFocusEffect(
    useCallback(() => {
      enfocado.current = true;
      void cargar();
      return () => {
        enfocado.current = false;
        solicitud.current += 1;
      };
    }, [cargar])
  );

  const reintentar = useCallback(() => {
    setEstadoLocal('cargando');
    setEstadoNube({ tipo: 'cargando' });
    void cargar();
  }, [cargar]);

  const hayReportes = mios.length > 0 || comunidad.length > 0;
  const hayError = estadoLocal === 'error' || estadoNube.tipo === 'error';
  const mostrarCargaInicial =
    !hayReportes && !hayError && estadoLocal === 'cargando' && estadoNube.tipo === 'cargando';

  return (
    <SafeAreaView style={styles.contenedor} edges={['left', 'right']}>
      <View style={styles.barra}>
        {estadoNube.tipo === 'cargando' ? (
          <Text style={styles.textoBarra}>🌐 Cargando reportes de la comunidad…</Text>
        ) : estadoNube.tipo === 'listo' ? (
          <Text style={styles.textoBarra}>
            🌐 {comunidad.length} reportes de la comunidad · {mios.length} tuyos
          </Text>
        ) : (
          <Text style={[styles.textoBarra, styles.error]}>{estadoNube.mensaje}</Text>
        )}
        {estadoLocal === 'error' ? (
          <Text style={[styles.textoBarra, styles.error]}>
            No se pudieron cargar tus reportes guardados.
          </Text>
        ) : null}
        {hayError ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reintentar carga de reportes"
            onPress={reintentar}
            style={styles.botonReintentar}
          >
            <Text style={styles.textoBoton}>Reintentar</Text>
          </Pressable>
        ) : null}
      </View>

      {mostrarCargaInicial ? (
        <View style={styles.estado}>
          <ActivityIndicator size="large" color={Colores.primario} />
          <Text style={styles.textoVacio}>Cargando reportes…</Text>
        </View>
      ) : hayReportes ? (
        <MapaReportes reportes={mios} comunidad={comunidad} />
      ) : (
        <View style={styles.estado}>
          <Text style={styles.icono}>🗺️</Text>
          <Text style={styles.textoVacio}>
            Aún no hay reportes con ubicación. Usa el botón de ubicación al crear uno.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Colores.tarjeta,
    borderBottomWidth: 1,
    borderColor: Colores.borde,
  },
  textoBarra: { color: Colores.texto, fontSize: 13, fontWeight: '600', flex: 1 },
  error: { color: Colores.error },
  botonReintentar: {
    backgroundColor: Colores.primario,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  textoBoton: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  estado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  icono: { fontSize: 40 },
  textoVacio: { color: Colores.textoSuave, textAlign: 'center' },
});
