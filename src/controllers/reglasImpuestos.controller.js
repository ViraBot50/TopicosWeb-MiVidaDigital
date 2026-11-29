// src/controllers/reglasImpuestos.controller.js
import * as servicio from '../services/reglas.service.js';
import { idNumerico } from '../utils/validaciones.js';

export async function listar(req, res) {
  res.json({ reglas: await servicio.listarReglas(req.user.id, req.datos.query) });
}

export async function detalle(req, res) {
  res.json({ regla: await servicio.buscarRegla(req.user.id, idNumerico(req.params.id)) });
}

export async function crear(req, res) {
  const regla = await servicio.crearRegla(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Regla creada correctamente.', regla });
}

export async function actualizar(req, res) {
  const regla = await servicio.actualizarRegla(req.user.id, idNumerico(req.params.id), req.datos.body);
  res.json({ mensaje: 'Regla actualizada correctamente.', regla });
}

export async function eliminar(req, res) {
  await servicio.eliminarRegla(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Regla eliminada correctamente.' });
}