import type { SQLiteDatabase } from 'expo-sqlite';

export type Reporte = {
  id: number;
  titulo: string;
  categoria: string;
  barrio: string;
  resuelto: number;
  creado_en: string;
  usuario_id: number | null;
};

export type DatosReporte = Pick<Reporte, 'titulo' | 'categoria' | 'barrio'>;

export function validarReporte(datos: DatosReporte): string | null {
  if (!datos.titulo.trim()) return 'Escribe una descripción para el reporte.';
  if (!datos.barrio.trim()) return 'Escribe el nombre del barrio.';
  return null;
}

export async function obtenerReportes(
  db: SQLiteDatabase,
  usuarioId: number,
  categoria?: string
): Promise<Reporte[]> {
  if (categoria) {
    return db.getAllAsync<Reporte>(
      'SELECT * FROM reportes WHERE usuario_id = ? AND categoria = ? ORDER BY id DESC',
      usuarioId,
      categoria
    );
  }

  return db.getAllAsync<Reporte>(
    'SELECT * FROM reportes WHERE usuario_id = ? ORDER BY id DESC',
    usuarioId
  );
}

export async function crearReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  datos: DatosReporte
): Promise<void> {
  await db.runAsync(
    'INSERT INTO reportes (titulo, categoria, barrio, creado_en, usuario_id) VALUES (?, ?, ?, ?, ?)',
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
    usuarioId
  );
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  reporte: Reporte,
  usuarioId: number
): Promise<void> {
  const nuevoEstado = reporte.resuelto ? 0 : 1;
  await db.runAsync(
    'UPDATE reportes SET resuelto = ? WHERE id = ? AND usuario_id = ?',
    nuevoEstado,
    reporte.id,
    usuarioId
  );
}

export async function eliminarReporte(
  db: SQLiteDatabase,
  id: number,
  usuarioId: number
): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ? AND usuario_id = ?', id, usuarioId);
}
