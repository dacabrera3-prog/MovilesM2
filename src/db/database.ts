import type { SQLiteDatabase } from 'expo-sqlite';

// Versión actual del esquema. Súbela cuando cambies las tablas.
const VERSION_BD = 2;

/**
 * Crea o actualiza las tablas. Se ejecuta UNA vez al abrir la app
 * (la llama <SQLiteProvider onInit={migrarBaseDeDatos}>).
 */
export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const versionActual = fila?.user_version ?? 0;

  if (versionActual >= VERSION_BD) return; // ya está al día

  if (versionActual === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS reportes (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo     TEXT    NOT NULL,
        categoria  TEXT    NOT NULL,
        barrio     TEXT    NOT NULL,
        resuelto   INTEGER NOT NULL DEFAULT 0,
        creado_en  TEXT    NOT NULL
      );
    `);
  }

  if (versionActual < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre          TEXT    NOT NULL,
        correo          TEXT    NOT NULL UNIQUE,
        sal             TEXT    NOT NULL,
        hash_password   TEXT    NOT NULL,
        intentos        INTEGER NOT NULL DEFAULT 0,
        bloqueado_hasta TEXT
      );

      CREATE TABLE IF NOT EXISTS sesiones (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        token_hash TEXT    NOT NULL UNIQUE,
        creado_en  TEXT    NOT NULL,
        expira_en  TEXT    NOT NULL,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
      );
    `);

    const columnas = await db.getAllAsync<{ name: string }>(
      'PRAGMA table_info(reportes)'
    );
    const tieneUsuario = columnas.some((columna) => columna.name === 'usuario_id');
    if (!tieneUsuario) {
      await db.execAsync('ALTER TABLE reportes ADD COLUMN usuario_id INTEGER');
    }
  }

  await db.execAsync(`PRAGMA user_version = ${VERSION_BD}`);
}