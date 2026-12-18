import { StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';
import type { ReportePublico } from '@/services/reportesNube';

export type MapaReportesProps = {
  reportes: Reporte[];
  comunidad: ReportePublico[];
};

export function MapaReportes({ reportes, comunidad }: MapaReportesProps) {
  return (
    <View style={styles.contenedor}>
      <Text style={styles.titulo}>Mapa interactivo</Text>
      <Text style={styles.descripcion}>
        El mapa interactivo está disponible en la aplicación móvil. Hay{' '}
        {reportes.length + comunidad.length} reportes con ubicación.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  titulo: { color: Colores.texto, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  descripcion: {
    color: Colores.textoSuave,
    fontSize: 15,
    marginTop: 10,
    textAlign: 'center',
  },
});
