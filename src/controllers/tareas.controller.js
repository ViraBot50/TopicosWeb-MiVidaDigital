import * as tareasService from '../services/tareas.service.js';
import { idNumerico } from '../utils/validaciones.js';

export async function listar(req, res) {
  res.json(await tareasService.listarTareas(req.user.id, req.datos.query));
}

export async function detalle(req, res) {
  res.json({ tarea: await tareasService.obtenerTarea(req.user.id, idNumerico(req.params.id)) });
}

export async function crear(req, res) {
  const tarea = await tareasService.crearTarea(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Tarea creada correctamente.', tarea });
}

export async function actualizar(req, res) {
  const tarea = await tareasService.actualizarTarea(req.user.id, idNumerico(req.params.id), req.datos.body);
  res.json({ mensaje: 'Tarea actualizada correctamente.', tarea });
}

export async function cambiarEstado(req, res) {
  const tarea = await tareasService.cambiarEstado(
    req.user.id, idNumerico(req.params.id), req.datos.body.estado
  );
  res.json({ mensaje: 'Estado actualizado correctamente.', tarea });
}

export async function eliminar(req, res) {
  await tareasService.eliminarTarea(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Tarea eliminada correctamente.' });
}