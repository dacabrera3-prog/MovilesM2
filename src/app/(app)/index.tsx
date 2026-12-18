import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { useSession } from '@/auth/SessionProvider';
import { ReporteItem } from '@/components/ReporteItem';
import { FotoYUbicacion } from '@/components/FotoYUbicacion';
import { Colores } from '@/constants/colores';
import {
  CATEGORIAS,
  crearReporte,
  eliminarReporte,
  listarReportes,
  cambiarEstadoReporte,
  contarPendientes,
  marcarPublicado,
  validarReporte,
  obtenerFotoReporte,
  type Categoria,
  type NuevoReporte,
  type Reporte,
} from '@/db/reportes';
import { borrarFotoPermanente, guardarFotoPermanente } from '@/native/camara';
import { notificarReporteGuardado } from '@/native/notificaciones';
import { mensajeDeError, publicarReporte } from '@/services/reportesNube';

const FORMULARIO_VACIO: NuevoReporte = {
  titulo: '',
  categoria: 'basura',
  barrio: '',
  fotoUri: null,
  latitud: null,
  longitud: null,
};

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSession();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [datos, setDatos] = useState<NuevoReporte>(FORMULARIO_VACIO);
  const [categoriaFiltro, setCategoriaFiltro] = useState<Categoria | null>(null);
  const [mensajeError, setMensajeError] = useState('');
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [publicacionesEnCurso, setPublicacionesEnCurso] = useState<Set<number>>(
    () => new Set()
  );
  const publicacionesEnCursoRef = useRef(new Set<number>());

  const cargar = useCallback(async () => {
    try {
      if (!usuario) return;
      setReportes(await listarReportes(db, usuario.id, categoriaFiltro ?? undefined));
      setMensajeError('');
    } catch (error) {
      console.error('No se pudieron cargar los reportes.', error);
      setMensajeError('No se pudieron cargar los reportes. Intenta de nuevo.');
    } finally {
      setCargando(false);
    }
  }, [db, categoriaFiltro, usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  async function guardar() {
    if (guardando) return;

    const error = validarReporte(datos);
    if (error) {
      setMensajeError(error);
      return;
    }

    setGuardando(true);
    setMensajeError('');
    setMensajeEstado('');
    let fotoPermanente: string | null = null;
    try {
      if (!usuario) return;
      const datosGuardados = { ...datos };
      fotoPermanente = datosGuardados.fotoUri
        ? await guardarFotoPermanente(datosGuardados.fotoUri)
        : null;
      await crearReporte(db, usuario.id, {
        ...datosGuardados,
        fotoUri: fotoPermanente,
      });
      setDatos(FORMULARIO_VACIO);
      await cargar();
      try {
        const pendientes = await contarPendientes(db, usuario.id);
        const notificado = await notificarReporteGuardado(datosGuardados.titulo, pendientes);
        setMensajeEstado(
          notificado
            ? 'Reporte guardado y notificación enviada.'
            : 'Reporte guardado. Puedes continuar sin activar notificaciones.'
        );
      } catch (error) {
        console.error('El reporte se guardó, pero no se pudo enviar la notificación.', error);
        setMensajeEstado('Reporte guardado, pero no se pudo enviar la notificación.');
      }
    } catch (error) {
      if (fotoPermanente) {
        try {
          borrarFotoPermanente(fotoPermanente);
        } catch (errorLimpieza) {
          console.error('No se pudo borrar la foto de un reporte no guardado.', errorLimpieza);
        }
      }
      console.error('No se pudo guardar el reporte.', error);
      setMensajeError('No se pudo guardar el reporte. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function actualizarReporte(accion: () => Promise<void>) {
    setMensajeError('');
    try {
      await accion();
      await cargar();
    } catch (error) {
      console.error('No se pudo actualizar el reporte.', error);
      setMensajeError('No se pudo actualizar el reporte. Intenta de nuevo.');
    }
  }

  async function publicar(reporte: Reporte) {
    if (
      !usuario ||
      reporte.remoto_id != null ||
      publicacionesEnCursoRef.current.has(reporte.id)
    ) {
      return;
    }

    publicacionesEnCursoRef.current.add(reporte.id);
    setPublicacionesEnCurso((actuales) => new Set(actuales).add(reporte.id));
    setMensajeError('');
    setMensajeEstado('');

    try {
      const remotoId = await publicarReporte(reporte);
      await marcarPublicado(db, usuario.id, reporte.id, remotoId);
      setMensajeEstado('Reporte publicado en la comunidad.');
      await cargar();
    } catch (error) {
      console.error('No se pudo publicar el reporte en la comunidad.', error);
      setMensajeError(`${mensajeDeError(error)} El reporte sigue guardado en tu celular.`);
    } finally {
      publicacionesEnCursoRef.current.delete(reporte.id);
      setPublicacionesEnCurso((actuales) => {
        const siguientes = new Set(actuales);
        siguientes.delete(reporte.id);
        return siguientes;
      });
    }
  }

  const encabezado = (
    <View>
      <Text style={styles.tituloPagina}>Reportes ambientales</Text>
      <Text style={styles.descripcion}>Cuéntanos qué problema encontraste en tu barrio.</Text>

      <View style={styles.formulario}>
        <Text style={styles.etiqueta}>¿Qué ocurre?</Text>
        <TextInput
          accessibilityLabel="Título del reporte"
          placeholder="Ej. Basura acumulada en la calle"
          placeholderTextColor={Colores.textoSuave}
          value={datos.titulo}
          onChangeText={(titulo) => setDatos((actual) => ({ ...actual, titulo }))}
          style={styles.input}
          maxLength={80}
          returnKeyType="next"
        />

        <Text style={styles.etiqueta}>Categoría</Text>
        <View style={styles.categorias}>
          {CATEGORIAS.map(({ valor, etiqueta }) => {
            const seleccionada = datos.categoria === valor;
            return (
              <Pressable
                key={valor}
                accessibilityRole="button"
                accessibilityState={{ selected: seleccionada }}
                onPress={() => setDatos((actual) => ({ ...actual, categoria: valor }))}
                style={[styles.chip, seleccionada && styles.chipSeleccionado]}
              >
                <Text style={[styles.textoChip, seleccionada && styles.textoChipSeleccionado]}>
                  {etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.etiqueta}>Barrio</Text>
        <TextInput
          accessibilityLabel="Barrio"
          placeholder="Nombre del barrio"
          placeholderTextColor={Colores.textoSuave}
          value={datos.barrio}
          onChangeText={(barrio) => setDatos((actual) => ({ ...actual, barrio }))}
          style={styles.input}
          maxLength={60}
          returnKeyType="done"
          onSubmitEditing={() => void guardar()}
        />

        <FotoYUbicacion
          fotoUri={datos.fotoUri ?? null}
          onFoto={(fotoUri) => setDatos((actual) => ({ ...actual, fotoUri }))}
          latitud={datos.latitud ?? null}
          longitud={datos.longitud ?? null}
          onUbicacion={(ubicacion) =>
            setDatos((actual) =>
              ubicacion
                ? {
                    ...actual,
                    latitud: ubicacion.latitud,
                    longitud: ubicacion.longitud,
                    barrio: ubicacion.barrio ?? actual.barrio,
                  }
                : { ...actual, latitud: null, longitud: null }
            )
          }
          onError={setMensajeError}
          onAviso={setMensajeEstado}
        />

        {mensajeError ? <Text style={styles.error}>{mensajeError}</Text> : null}
        {mensajeEstado ? <Text style={styles.mensajeEstado}>{mensajeEstado}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
          onPress={() => void guardar()}
          style={({ pressed }) => [
            styles.botonGuardar,
            pressed && styles.botonPresionado,
            guardando && styles.botonDeshabilitado,
          ]}
        >
          {guardando ? (
            <ActivityIndicator color={Colores.tarjeta} />
          ) : (
            <Text style={styles.textoBotonGuardar}>Crear reporte</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.subtitulo}>Reportes recientes</Text>
      <Text style={styles.etiquetaFiltro}>Filtrar por categoría</Text>
      <View style={styles.categoriasFiltro}>
        {[
          { valor: null, etiqueta: 'Todas' },
          ...CATEGORIAS.map(({ valor, etiqueta }) => ({ valor, etiqueta })),
        ].map(({ valor, etiqueta }) => {
          const seleccionada = categoriaFiltro === valor;
          return (
            <Pressable
              key={etiqueta}
              accessibilityRole="button"
              accessibilityState={{ selected: seleccionada }}
              onPress={() => setCategoriaFiltro(valor)}
              style={[styles.chip, seleccionada && styles.chipSeleccionado]}
            >
              <Text style={[styles.textoChip, seleccionada && styles.textoChipSeleccionado]}>
                {etiqueta}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <KeyboardAvoidingView
        style={styles.contenedor}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {cargando ? (
          <View style={styles.cargando}>
            <ActivityIndicator size="large" color={Colores.primario} />
          </View>
        ) : (
          <FlatList
            data={reportes}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <ReporteItem
                reporte={item}
                onToggle={(reporte) =>
                  usuario
                    ? void actualizarReporte(() =>
                        cambiarEstadoReporte(db, usuario.id, reporte.id, !reporte.resuelto)
                      )
                    : undefined
                }
                onDelete={(reporte) =>
                  usuario
                    ? void actualizarReporte(async () => {
                        const fotoUri = await obtenerFotoReporte(db, reporte.id, usuario.id);
                        await eliminarReporte(db, usuario.id, reporte.id);
                        if (fotoUri) borrarFotoPermanente(fotoUri);
                      })
                    : undefined
                }
                onPublish={(reporte) => void publicar(reporte)}
                publicando={publicacionesEnCurso.has(item.id)}
              />
            )}
            ListHeaderComponent={encabezado}
            ListEmptyComponent={
              <Text style={styles.vacio}>
                {categoriaFiltro
                  ? `No hay reportes en la categoría ${
                      CATEGORIAS.find((item) => item.valor === categoriaFiltro)?.etiqueta ??
                      categoriaFiltro
                    }.`
                  : 'Todavía no hay reportes. ¡Crea el primero!'}
              </Text>
            }
            contentContainerStyle={styles.lista}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colores.fondo },
  contenedor: { flex: 1 },
  lista: { padding: 20, paddingBottom: 32, gap: 12 },
  cargando: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tituloPagina: { color: Colores.texto, fontSize: 26, fontWeight: '700' },
  descripcion: { color: Colores.textoSuave, fontSize: 15, marginTop: 6, marginBottom: 18 },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: '600', marginTop: 2 },
  input: {
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  categorias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderColor: Colores.borde,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chipSeleccionado: { backgroundColor: Colores.primario, borderColor: Colores.primario },
  textoChip: { color: Colores.texto, fontSize: 14 },
  textoChipSeleccionado: { color: Colores.tarjeta, fontWeight: '600' },
  etiquetaFiltro: { color: Colores.textoSuave, fontSize: 14, marginTop: 10 },
  categoriasFiltro: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  error: { color: Colores.error, fontSize: 14 },
  mensajeEstado: { color: Colores.textoSuave, fontSize: 13 },
  botonGuardar: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 4,
  },
  botonPresionado: { opacity: 0.8 },
  botonDeshabilitado: { opacity: 0.65 },
  textoBotonGuardar: { color: Colores.tarjeta, fontSize: 16, fontWeight: '700' },
  subtitulo: { color: Colores.texto, fontSize: 20, fontWeight: '700', marginTop: 22 },
  vacio: { color: Colores.textoSuave, fontSize: 15, paddingVertical: 20, textAlign: 'center' },
});
