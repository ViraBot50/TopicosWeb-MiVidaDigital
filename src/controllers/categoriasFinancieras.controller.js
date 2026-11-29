// src/controllers/categoriasFinancieras.controller.js
import * as servicio from '../services/categoriasFinancieras.service.js';
import { idNumerico } from '../utils/validaciones.js';

export async function listar(req, res) {
  res.json({ categorias: await servicio.listarCategoriasFinancieras(req.user.id, req.datos.query) });
}

export async function crear(req, res) {
  const categoria = await servicio.crearCategoriaFinanciera(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Categoría creada correctamente.', categoria });
}

export async function actualizar(req, res) {
  const categoria = await servicio.actualizarCategoriaFinanciera(req.user.id, idNumerico(req.params.id), req.datos.body);
  res.json({ mensaje: 'Categoría actualizada correctamente.', categoria });
}

export async function eliminar(req, res) {
  await servicio.eliminarCategoriaFinanciera(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Categoría eliminada correctamente.' });
}