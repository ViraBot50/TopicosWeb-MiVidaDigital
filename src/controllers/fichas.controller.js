import * as fichasService from '../services/fichas.service.js';
import { idNumerico } from '../utils/validaciones.js';

export async function listar(req, res) {
  res.json(await fichasService.listarFichas(req.user.id, req.datos.query));
}

export async function detalle(req, res) {
  res.json({ ficha: await fichasService.obtenerFicha(req.user.id, idNumerico(req.params.id)) });
}

export async function crear(req, res) {
  const ficha = await fichasService.crearFicha(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Ficha creada correctamente.', ficha });
}

export async function actualizar(req, res) {
  const ficha = await fichasService.actualizarFicha(req.user.id, idNumerico(req.params.id), req.datos.body);
  res.json({ mensaje: 'Ficha actualizada correctamente.', ficha });
}

export async function eliminar(req, res) {
  await fichasService.eliminarFicha(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Ficha eliminada correctamente.' });
}