import type { SQLiteDatabase } from 'expo-sqlite';

export type Reporte = {
  id: number;
  titulo: string;
  categoria: string;
  barrio: string;
  resuelto: number;
  creado_en: string;
};

export type DatosReporte = Pick<Reporte, 'titulo' | 'categoria' | 'barrio'>;

export function validarReporte(datos: DatosReporte): string | null {
  if (!datos.titulo.trim()) return 'Escribe una descripción para el reporte.';
  if (!datos.barrio.trim()) return 'Escribe el nombre del barrio.';
  return null;
}

export async function obtenerReportes(
  db: SQLiteDatabase,
  categoria?: string
): Promise<Reporte[]> {
  if (categoria) {
    return db.getAllAsync<Reporte>(
      'SELECT * FROM reportes WHERE categoria = ? ORDER BY id DESC',
      categoria
    );
  }

  return db.getAllAsync<Reporte>('SELECT * FROM reportes ORDER BY id DESC');
}

export async function crearReporte(db: SQLiteDatabase, datos: DatosReporte): Promise<void> {
  await db.runAsync(
    'INSERT INTO reportes (titulo, categoria, barrio, creado_en) VALUES (?, ?, ?, ?)',
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString()
  );
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  reporte: Reporte
): Promise<void> {
  const nuevoEstado = reporte.resuelto ? 0 : 1;
  await db.runAsync('UPDATE reportes SET resuelto = ? WHERE id = ?', nuevoEstado, reporte.id);
}

export async function eliminarReporte(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ?', id);
}
