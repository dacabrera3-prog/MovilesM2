import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';

type Props = {
  reporte: Reporte;
  onToggle: (reporte: Reporte) => void;
  onDelete: (reporte: Reporte) => void;
};

const ICONOS_CATEGORIA: Record<string, string> = {
  Basura: '🗑️',
  Agua: '💧',
  Aire: '🌫️',
  'Áreas verdes': '🌳',
};

export function ReporteItem({ reporte, onToggle, onDelete }: Props) {
  const resuelto = reporte.resuelto === 1;

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.icono} accessibilityLabel={`Categoría ${reporte.categoria}`}>
        {ICONOS_CATEGORIA[reporte.categoria] ?? '📍'}
      </Text>
      <View style={styles.detalles}>
        <Text style={[styles.titulo, resuelto && styles.tituloResuelto]}>{reporte.titulo}</Text>
        <Text style={styles.info}>
          {reporte.categoria} · {reporte.barrio}
        </Text>
        <Text style={[styles.estado, resuelto && styles.estadoResuelto]}>
          {resuelto ? 'Resuelto' : 'Pendiente'}
        </Text>
      </View>
      <View style={styles.acciones}>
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
  textoAccion: { color: Colores.exito, fontSize: 21, fontWeight: '700' },
  textoEliminar: { color: Colores.error, fontSize: 26, lineHeight: 28 },
  presionado: { opacity: 0.65 },
});
