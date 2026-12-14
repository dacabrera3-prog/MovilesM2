import { useCallback, useState } from 'react';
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
import { Colores } from '@/constants/colores';
import {
  crearReporte,
  eliminarReporte,
  obtenerReportes,
  cambiarEstadoReporte,
  validarReporte,
  type DatosReporte,
  type Reporte,
} from '@/db/reportes';

const CATEGORIAS = ['Basura', 'Agua', 'Aire', 'Áreas verdes'];
const FORMULARIO_VACIO: DatosReporte = { titulo: '', categoria: CATEGORIAS[0], barrio: '' };

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSession();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [datos, setDatos] = useState<DatosReporte>(FORMULARIO_VACIO);
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      if (!usuario) return;
      setReportes(await obtenerReportes(db, usuario.id, categoriaFiltro ?? undefined));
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
    try {
      if (!usuario) return;
      await crearReporte(db, usuario.id, datos);
      setDatos(FORMULARIO_VACIO);
      await cargar();
    } catch (error) {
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
          maxLength={120}
          returnKeyType="next"
        />

        <Text style={styles.etiqueta}>Categoría</Text>
        <View style={styles.categorias}>
          {CATEGORIAS.map((categoria) => {
            const seleccionada = datos.categoria === categoria;
            return (
              <Pressable
                key={categoria}
                accessibilityRole="button"
                accessibilityState={{ selected: seleccionada }}
                onPress={() => setDatos((actual) => ({ ...actual, categoria }))}
                style={[styles.chip, seleccionada && styles.chipSeleccionado]}
              >
                <Text style={[styles.textoChip, seleccionada && styles.textoChipSeleccionado]}>
                  {categoria}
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
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={() => void guardar()}
        />

        {mensajeError ? <Text style={styles.error}>{mensajeError}</Text> : null}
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
        {[null, ...CATEGORIAS].map((categoria) => {
          const seleccionada = categoriaFiltro === categoria;
          const etiqueta = categoria ?? 'Todas';
          return (
            <Pressable
              key={etiqueta}
              accessibilityRole="button"
              accessibilityState={{ selected: seleccionada }}
              onPress={() => setCategoriaFiltro(categoria)}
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
                    ? void actualizarReporte(() => cambiarEstadoReporte(db, reporte, usuario.id))
                    : undefined
                }
                onDelete={(reporte) =>
                  usuario
                    ? void actualizarReporte(() => eliminarReporte(db, reporte.id, usuario.id))
                    : undefined
                }
              />
            )}
            ListHeaderComponent={encabezado}
            ListEmptyComponent={
              <Text style={styles.vacio}>
                {categoriaFiltro
                  ? `No hay reportes en la categoría ${categoriaFiltro}.`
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
