import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colores } from '@/constants/colores';
import { elegirDeGaleria, tomarFoto } from '@/native/camara';
import { obtenerUbicacion, type UbicacionReporte } from '@/native/ubicacion';

type Props = {
  fotoUri: string | null;
  onFoto: (uri: string | null) => void;
  latitud: number | null;
  longitud: number | null;
  onUbicacion: (ubicacion: UbicacionReporte | null) => void;
  onError: (mensaje: string) => void;
  onAviso: (mensaje: string) => void;
};

export function FotoYUbicacion({
  fotoUri,
  onFoto,
  latitud,
  longitud,
  onUbicacion,
  onError,
  onAviso,
}: Props) {
  const [procesando, setProcesando] = useState(false);

  async function seleccionarFoto(accion: typeof tomarFoto) {
    if (procesando) return;
    setProcesando(true);
    onError('');
    onAviso('');
    try {
      const resultado = await accion();
      if (resultado && 'error' in resultado) {
        onError(resultado.error);
      } else if (resultado) {
        onFoto(resultado.uri);
      }
    } catch (error) {
      console.error('No se pudo seleccionar la foto.', error);
      onError('No se pudo abrir la cámara o galería. Intenta de nuevo.');
    } finally {
      setProcesando(false);
    }
  }

  async function solicitarUbicacion() {
    if (procesando) return;
    setProcesando(true);
    onError('');
    onAviso('');
    try {
      const resultado = await obtenerUbicacion();
      if ('error' in resultado) {
        onError(resultado.error);
      } else {
        onUbicacion(resultado.ubicacion);
        if (resultado.aviso) onAviso(resultado.aviso);
      }
    } catch (error) {
      console.error('No se pudo solicitar la ubicación.', error);
      onError('No se pudo obtener la ubicación. Intenta de nuevo.');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>Foto del problema (opcional)</Text>
      <View style={styles.acciones}>
        <BotonAccion
          titulo="📷 Tomar foto"
          disabled={procesando}
          onPress={() => void seleccionarFoto(tomarFoto)}
        />
        <BotonAccion
          titulo="🖼️ Galería"
          disabled={procesando}
          onPress={() => void seleccionarFoto(elegirDeGaleria)}
        />
      </View>

      {fotoUri ? (
        <View style={styles.fotoFila}>
          <Image source={{ uri: fotoUri }} style={styles.foto} accessibilityLabel="Vista previa de la foto" />
          <Text style={styles.detalle}>La foto se guardará con el reporte.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar foto"
            onPress={() => onFoto(null)}
            style={styles.botonQuitar}
          >
            <Text style={styles.textoQuitar}>×</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.etiqueta}>Ubicación GPS (opcional)</Text>
      <BotonAccion
        titulo="📍 Obtener mi ubicación"
        disabled={procesando}
        onPress={() => void solicitarUbicacion()}
      />
      {procesando ? <ActivityIndicator color={Colores.primario} /> : null}
      {latitud !== null && longitud !== null ? (
        <View style={styles.ubicacionFila}>
          <Text style={styles.detalle}>
            Coordenadas: {latitud.toFixed(5)}, {longitud.toFixed(5)}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onUbicacion(null)}
            style={styles.botonQuitarUbicacion}
          >
            <Text style={styles.textoQuitarUbicacion}>Quitar ubicación</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.detalle}>Puedes continuar sin dar permiso de ubicación.</Text>
      )}
    </View>
  );
}

function BotonAccion({
  titulo,
  disabled,
  onPress,
}: {
  titulo: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        pressed && styles.botonPresionado,
        disabled && styles.botonDeshabilitado,
      ]}
    >
      <Text style={styles.textoBoton}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 9, marginTop: 4 },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: '600', marginTop: 6 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  boton: {
    alignItems: 'center',
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  textoBoton: { color: Colores.texto, fontSize: 14, fontWeight: '600' },
  botonPresionado: { opacity: 0.75 },
  botonDeshabilitado: { opacity: 0.55 },
  fotoFila: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  foto: { borderRadius: 8, height: 68, width: 90 },
  detalle: { color: Colores.textoSuave, flex: 1, fontSize: 13 },
  botonQuitar: {
    alignItems: 'center',
    backgroundColor: '#FDECEC',
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  textoQuitar: { color: Colores.error, fontSize: 24, lineHeight: 28 },
  ubicacionFila: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  botonQuitarUbicacion: { padding: 6 },
  textoQuitarUbicacion: { color: Colores.error, fontSize: 13, fontWeight: '600' },
});
