import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
};

export type DatosRegistro = {
  nombre: string;
  correo: string;
  password: string;
  confirmarPassword: string;
};

export type ResultadoAutenticacion =
  | { ok: true; usuario: Usuario; token: string }
  | { ok: false; mensaje: string };

const ITERACIONES_HASH = 1000;
const DURACION_SESION_MS = 24 * 60 * 60 * 1000;
const INTENTOS_PERMITIDOS = 5;
const DURACION_BLOQUEO_MS = 15 * 60 * 1000;

function bytesHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function crearBytesAleatorios(cantidad: number): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(cantidad);
  return bytesHex(bytes);
}

export async function crearHashPassword(password: string, sal: string): Promise<string> {
  let hash = `${sal}:${password}`;
  for (let iteracion = 0; iteracion < ITERACIONES_HASH; iteracion += 1) {
    hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, hash);
  }
  return hash;
}

export async function crearHashToken(token: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, token);
}

export function validarRegistro(datos: DatosRegistro): string | null {
  if (datos.nombre.trim().length < 3) {
    return 'El nombre debe tener al menos 3 caracteres.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (datos.password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (datos.password !== datos.confirmarPassword) {
    return 'Las contraseñas no coinciden.';
  }
  return null;
}

export async function registrarUsuario(
  db: SQLiteDatabase,
  datos: DatosRegistro
): Promise<ResultadoAutenticacion> {
  const error = validarRegistro(datos);
  if (error) return { ok: false, mensaje: error };

  const correo = datos.correo.trim().toLowerCase();
  const existente = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuarios WHERE correo = ?',
    correo
  );
  if (existente) {
    return { ok: false, mensaje: 'Ya existe una cuenta con ese correo.' };
  }

  const sal = await crearBytesAleatorios(16);
  const hashPassword = await crearHashPassword(datos.password, sal);
  const resultado = await db.runAsync(
    `INSERT INTO usuarios
      (nombre, correo, sal, hash_password, intentos, bloqueado_hasta)
     VALUES (?, ?, ?, ?, 0, NULL)`,
    datos.nombre.trim(),
    correo,
    sal,
    hashPassword
  );

  const usuarioId = Number(resultado.lastInsertRowId);
  const token = await crearBytesAleatorios(32);
  await crearSesion(db, usuarioId, token);

  return {
    ok: true,
    usuario: { id: usuarioId, nombre: datos.nombre.trim(), correo },
    token,
  };
}

export async function iniciarSesion(
  db: SQLiteDatabase,
  correoIngresado: string,
  password: string
): Promise<ResultadoAutenticacion> {
  if (!correoIngresado.trim() || !password) {
    return { ok: false, mensaje: 'Ingresa tu correo y contraseña.' };
  }

  const correo = correoIngresado.trim().toLowerCase();
  const usuario = await db.getFirstAsync<{
    id: number;
    nombre: string;
    correo: string;
    sal: string;
    hash_password: string;
    intentos: number;
    bloqueado_hasta: string | null;
  }>(
    `SELECT id, nombre, correo, sal, hash_password, intentos, bloqueado_hasta
     FROM usuarios WHERE correo = ?`,
    correo
  );

  if (!usuario) {
    return { ok: false, mensaje: 'Correo o contraseña incorrectos.' };
  }

  if (usuario.bloqueado_hasta) {
    const bloqueadoHasta = new Date(usuario.bloqueado_hasta).getTime();
    if (bloqueadoHasta > Date.now()) {
      return { ok: false, mensaje: 'La cuenta está bloqueada temporalmente. Intenta más tarde.' };
    }
  }

  const hashIngresado = await crearHashPassword(password, usuario.sal);
  if (hashIngresado !== usuario.hash_password) {
    const intentos = usuario.intentos + 1;
    if (intentos >= INTENTOS_PERMITIDOS) {
      const bloqueadoHasta = new Date(Date.now() + DURACION_BLOQUEO_MS).toISOString();
      await db.runAsync(
        'UPDATE usuarios SET intentos = 0, bloqueado_hasta = ? WHERE id = ?',
        bloqueadoHasta,
        usuario.id
      );
      return { ok: false, mensaje: 'La cuenta fue bloqueada por 15 minutos.' };
    }

    await db.runAsync('UPDATE usuarios SET intentos = ? WHERE id = ?', intentos, usuario.id);
    return { ok: false, mensaje: 'Correo o contraseña incorrectos.' };
  }

  await db.runAsync(
    'UPDATE usuarios SET intentos = 0, bloqueado_hasta = NULL WHERE id = ?',
    usuario.id
  );

  await db.runAsync('DELETE FROM sesiones WHERE usuario_id = ?', usuario.id);
  const token = await crearBytesAleatorios(32);
  await crearSesion(db, usuario.id, token);

  return {
    ok: true,
    usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo },
    token,
  };
}

export async function crearSesion(
  db: SQLiteDatabase,
  usuarioId: number,
  token: string
): Promise<void> {
  const tokenHash = await crearHashToken(token);
  const ahora = new Date();
  await db.runAsync(
    'INSERT INTO sesiones (usuario_id, token_hash, creado_en, expira_en) VALUES (?, ?, ?, ?)',
    usuarioId,
    tokenHash,
    ahora.toISOString(),
    new Date(ahora.getTime() + DURACION_SESION_MS).toISOString()
  );
}

export async function obtenerSesion(
  db: SQLiteDatabase,
  token: string
): Promise<Usuario | null> {
  const tokenHash = await crearHashToken(token);
  const sesion = await db.getFirstAsync<{
    usuario_id: number;
    expira_en: string;
  }>(
    'SELECT usuario_id, expira_en FROM sesiones WHERE token_hash = ?',
    tokenHash
  );
  if (!sesion || new Date(sesion.expira_en).getTime() <= Date.now()) {
    if (sesion) {
      await db.runAsync('DELETE FROM sesiones WHERE token_hash = ?', tokenHash);
    }
    return null;
  }

  const usuario = await db.getFirstAsync<Usuario>(
    'SELECT id, nombre, correo FROM usuarios WHERE id = ?',
    sesion.usuario_id
  );
  return usuario ?? null;
}

export async function cerrarSesion(db: SQLiteDatabase, token: string): Promise<void> {
  const tokenHash = await crearHashToken(token);
  await db.runAsync('DELETE FROM sesiones WHERE token_hash = ?', tokenHash);
}
