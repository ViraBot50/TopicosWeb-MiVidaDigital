import * as recordatoriosService from '../services/recordatorios.service.js';
import { idNumerico } from '../utils/validaciones.js';

export async function listar(req, res) {
  res.json(await recordatoriosService.listarRecordatorios(req.user.id, req.datos.query));
}

export async function detalle(req, res) {
  const recordatorio = await recordatoriosService.obtenerRecordatorio(req.user.id, idNumerico(req.params.id));
  res.json({ recordatorio });
}

export async function crear(req, res) {
  const recordatorio = await recordatoriosService.crearRecordatorio(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Recordatorio creado correctamente.', recordatorio });
}

export async function actualizar(req, res) {
  const recordatorio = await recordatoriosService.actualizarRecordatorio(
    req.user.id, idNumerico(req.params.id), req.datos.body
  );
  res.json({ mensaje: 'Recordatorio actualizado correctamente.', recordatorio });
}

export async function eliminar(req, res) {
  await recordatoriosService.eliminarRecordatorio(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Recordatorio eliminado correctamente.' });
}