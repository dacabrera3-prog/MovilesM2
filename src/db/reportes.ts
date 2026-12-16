import type { SQLiteDatabase } from 'expo-sqlite';

export type Categoria = 'basura' | 'areas_verdes' | 'agua' | 'otro';

export const CATEGORIAS: { valor: Categoria; etiqueta: string; icono: string }[] = [
  { valor: 'basura', etiqueta: 'Basura', icono: '🗑️' },
  { valor: 'areas_verdes', etiqueta: 'Áreas verdes', icono: '🌳' },
  { valor: 'agua', etiqueta: 'Agua', icono: '💧' },
  { valor: 'otro', etiqueta: 'Otro', icono: '📌' },
];

type FilaReporte = {
  id: number;
  titulo: string;
  categoria: string;
  barrio: string;
  resuelto: number;
  creado_en: string;
  usuario_id: number | null;
  foto_uri: string | null;
  latitud: number | null;
  longitud: number | null;
  remoto_id: number | null;
};

export type Reporte = Omit<FilaReporte, 'categoria' | 'resuelto'> & {
  categoria: Categoria;
  resuelto: boolean;
};

export type NuevoReporte = {
  titulo: string;
  categoria: Categoria;
  barrio: string;
  fotoUri?: string | null;
  latitud?: number | null;
  longitud?: number | null;
};

const CATEGORIAS_ANTERIORES: Record<string, Categoria> = {
  Basura: 'basura',
  'Áreas verdes': 'areas_verdes',
  Agua: 'agua',
  Aire: 'otro',
};

const ETIQUETAS_ANTERIORES: Record<Categoria, string> = {
  basura: 'Basura',
  areas_verdes: 'Áreas verdes',
  agua: 'Agua',
  otro: 'Otro',
};

function esCategoria(valor: string): valor is Categoria {
  return CATEGORIAS.some((categoria) => categoria.valor === valor);
}

function convertirCategoria(valor: string): Categoria {
  const normalizada = CATEGORIAS_ANTERIORES[valor] ?? valor;
  if (!esCategoria(normalizada)) {
    throw new Error(`Categoría desconocida en SQLite: ${valor}`);
  }
  return normalizada;
}

function aReporte(fila: FilaReporte): Reporte {
  return {
    ...fila,
    categoria: convertirCategoria(fila.categoria),
    resuelto: fila.resuelto === 1,
  };
}

export function validarReporte(datos: NuevoReporte): string | null {
  const titulo = datos.titulo.trim();
  if (titulo.length < 5 || titulo.length > 80) {
    return 'El título debe tener entre 5 y 80 caracteres.';
  }
  if (!CATEGORIAS.some((categoria) => categoria.valor === datos.categoria)) {
    return 'Elige una categoría válida.';
  }
  if (datos.barrio.trim().length < 1 || datos.barrio.trim().length > 60) {
    return 'Indica un barrio de hasta 60 caracteres.';
  }

  const tieneLatitud = datos.latitud != null;
  const tieneLongitud = datos.longitud != null;
  if (tieneLatitud !== tieneLongitud) return 'La ubicación está incompleta.';
  if (
    datos.latitud != null &&
    datos.longitud != null &&
    (Math.abs(datos.latitud) > 90 || Math.abs(datos.longitud) > 180)
  ) {
    return 'Las coordenadas no son válidas.';
  }

  return null;
}

export async function listarReportes(
  db: SQLiteDatabase,
  usuarioId: number,
  categoria?: Categoria
): Promise<Reporte[]> {
  let filas: FilaReporte[];

  if (categoria) {
    const categoriasPermitidas = [
      categoria,
      ETIQUETAS_ANTERIORES[categoria],
      ...(categoria === 'otro' ? ['Aire'] : []),
    ];
    const parametros = categoriasPermitidas.map(() => '?').join(', ');
    filas = await db.getAllAsync<FilaReporte>(
      `SELECT * FROM reportes
       WHERE usuario_id = ? AND categoria IN (${parametros})
       ORDER BY resuelto ASC, id DESC`,
      usuarioId,
      ...categoriasPermitidas
    );
  } else {
    filas = await db.getAllAsync<FilaReporte>(
      'SELECT * FROM reportes WHERE usuario_id = ? ORDER BY resuelto ASC, id DESC',
      usuarioId
    );
  }

  return filas.map(aReporte);
}

export async function crearReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  datos: NuevoReporte
): Promise<number> {
  const error = validarReporte(datos);
  if (error) throw new Error(error);

  const resultado = await db.runAsync(
    `INSERT INTO reportes
      (titulo, categoria, barrio, creado_en, usuario_id, foto_uri, latitud, longitud)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
    usuarioId,
    datos.fotoUri ?? null,
    datos.latitud ?? null,
    datos.longitud ?? null
  );
  return Number(resultado.lastInsertRowId);
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  id: number,
  resuelto: boolean
): Promise<void> {
  await db.runAsync(
    'UPDATE reportes SET resuelto = ? WHERE id = ? AND usuario_id = ?',
    resuelto ? 1 : 0,
    id,
    usuarioId
  );
}

export async function marcarPublicado(
  db: SQLiteDatabase,
  usuarioId: number,
  id: number,
  remotoId: number
): Promise<void> {
  await db.runAsync(
    'UPDATE reportes SET remoto_id = ? WHERE id = ? AND usuario_id = ?',
    remotoId,
    id,
    usuarioId
  );
}

export async function obtenerFotoReporte(
  db: SQLiteDatabase,
  id: number,
  usuarioId: number
): Promise<string | null> {
  const reporte = await db.getFirstAsync<{ foto_uri: string | null }>(
    'SELECT foto_uri FROM reportes WHERE id = ? AND usuario_id = ?',
    id,
    usuarioId
  );
  return reporte?.foto_uri ?? null;
}

export async function eliminarReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  id: number
): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ? AND usuario_id = ?', id, usuarioId);
}

export async function contarPendientes(
  db: SQLiteDatabase,
  usuarioId: number
): Promise<number> {
  const fila = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM reportes WHERE resuelto = 0 AND usuario_id = ?',
    usuarioId
  );
  return fila?.total ?? 0;
}
