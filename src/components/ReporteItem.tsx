import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colores } from '@/constants/colores';
import { CATEGORIAS, type Reporte } from '@/db/reportes';

type Props = {
  reporte: Reporte;
  onToggle: (reporte: Reporte) => void;
  onDelete: (reporte: Reporte) => void;
  onPublish: (reporte: Reporte) => void;
  publicando: boolean;
};

export function ReporteItem({
  reporte,
  onToggle,
  onDelete,
  onPublish,
  publicando,
}: Props) {
  const resuelto = reporte.resuelto;
  const categoria = CATEGORIAS.find((item) => item.valor === reporte.categoria);
  const [mostrarFoto, setMostrarFoto] = useState(false);
  const tieneUbicacion = reporte.latitud != null && reporte.longitud != null;
  const fecha = new Date(reporte.creado_en).toLocaleDateString('es-EC');

  return (
    <View style={styles.tarjeta}>
      {reporte.foto_uri ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ampliar foto del reporte"
          onPress={() => setMostrarFoto(true)}
        >
          <Image
            source={{ uri: reporte.foto_uri }}
            style={styles.miniatura}
            accessibilityLabel="Foto del reporte"
          />
        </Pressable>
      ) : (
        <Text
          style={styles.icono}
          accessibilityLabel={`Categoría ${categoria?.etiqueta ?? reporte.categoria}`}
        >
          {categoria?.icono ?? '📍'}
        </Text>
      )}
      <View style={styles.detalles}>
        <Text style={[styles.titulo, resuelto && styles.tituloResuelto]}>{reporte.titulo}</Text>
        <Text style={styles.info}>
          {categoria?.etiqueta ?? reporte.categoria} · {reporte.barrio} · {fecha}
        </Text>
        <Text style={[styles.estado, resuelto && styles.estadoResuelto]}>
          {resuelto ? 'Resuelto' : 'Pendiente'}
        </Text>
        {tieneUbicacion ? (
          <Text style={styles.coordenadas}>
            GPS: {reporte.latitud?.toFixed(5)}, {reporte.longitud?.toFixed(5)}
          </Text>
        ) : null}
        {reporte.remoto_id != null ? (
          <Text style={styles.nube}>☁️ Publicado en la comunidad</Text>
        ) : null}
      </View>
      <View style={styles.acciones}>
        {tieneUbicacion && reporte.remoto_id == null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Publicar en la comunidad"
            disabled={publicando}
            onPress={() => onPublish(reporte)}
            style={({ pressed }) => [
              styles.boton,
              styles.botonPublicar,
              pressed && styles.presionado,
              publicando && styles.botonDeshabilitado,
            ]}
          >
            {publicando ? (
              <ActivityIndicator color={Colores.tarjeta} size="small" />
            ) : (
              <Text style={styles.textoPublicar}>☁️</Text>
            )}
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={resuelto ? 'Marcar como pendiente' : 'Marcar como resuelto'}
          onPress={() => onToggle(reporte)}
          style={({ pressed }) => [styles.boton, styles.botonResolver, pressed && styles.presionado]}
        >
          <Text style={styles.textoAccion}>{resuelto ? '↶' : '✓'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar reporte"
          onPress={() => onDelete(reporte)}
          style={({ pressed }) => [styles.boton, styles.botonEliminar, pressed && styles.presionado]}
        >
          <Text style={[styles.textoAccion, styles.textoEliminar]}>×</Text>
        </Pressable>
      </View>
      <Modal
        animationType="fade"
        onRequestClose={() => setMostrarFoto(false)}
        transparent
        visible={mostrarFoto}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar foto ampliada"
          onPress={() => setMostrarFoto(false)}
          style={styles.fotoAmpliadaFondo}
        >
          {reporte.foto_uri ? (
            <Image
              source={{ uri: reporte.foto_uri }}
              resizeMode="contain"
              style={styles.fotoAmpliada}
            />
          ) : null}
          <Text style={styles.cerrarFoto}>Cerrar ×</Text>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    alignItems: 'center',
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  icono: { fontSize: 24 },
  detalles: { flex: 1, gap: 3 },
  titulo: { color: Colores.texto, fontSize: 16, fontWeight: '600' },
  tituloResuelto: { textDecorationLine: 'line-through', color: Colores.textoSuave },
  info: { color: Colores.textoSuave, fontSize: 13 },
  estado: { color: Colores.acento, fontSize: 12, fontWeight: '600' },
  estadoResuelto: { color: Colores.exito },
  coordenadas: { color: Colores.textoSuave, fontSize: 11 },
  nube: { color: Colores.primario, fontSize: 12, fontWeight: '600' },
  miniatura: { backgroundColor: Colores.borde, borderRadius: 8, height: 48, width: 48 },
  acciones: { gap: 8 },
  boton: {
    alignItems: 'center',
    borderRadius: 20,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  botonResolver: { backgroundColor: '#E7F8F1' },
  botonEliminar: { backgroundColor: '#FDECEC' },
  botonPublicar: { backgroundColor: Colores.primario },
  textoAccion: { color: Colores.exito, fontSize: 21, fontWeight: '700' },
  textoEliminar: { color: Colores.error, fontSize: 26, lineHeight: 28 },
  textoPublicar: { color: Colores.tarjeta, fontSize: 18 },
  botonDeshabilitado: { opacity: 0.65 },
  presionado: { opacity: 0.65 },
  fotoAmpliadaFondo: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  fotoAmpliada: { height: '75%', width: '100%' },
  cerrarFoto: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginTop: 16 },
});
