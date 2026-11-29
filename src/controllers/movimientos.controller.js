// src/controllers/movimientos.controller.js
import * as movimientosService from '../services/movimientos.service.js';
import { idNumerico } from '../utils/validaciones.js';

import { enviarCsv } from '../utils/csv.js';
import { hoyEnZona } from '../utils/fechas.js';
import { obtenerZonaHoraria } from '../services/perfil.service.js';

export async function exportarCsv(req, res) {
  const csv = await movimientosService.exportarMovimientosCsv(req.user.id, req.datos.query);
  enviarCsv(res, csv, 'movimientos', hoyEnZona(await obtenerZonaHoraria(req.user.id)));
}

export async function listar(req, res) {
  res.json(await movimientosService.listarMovimientos(req.user.id, req.datos.query));
}

export async function detalle(req, res) {
  res.json({ movimiento: await movimientosService.obtenerMovimiento(req.user.id, idNumerico(req.params.id)) });
}

export async function crear(req, res) {
  const movimiento = await movimientosService.crearMovimiento(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Movimiento registrado correctamente.', movimiento });
}

export async function actualizar(req, res) {
  const movimiento = await movimientosService.actualizarMovimiento(
    req.user.id, idNumerico(req.params.id), req.datos.body
  );
  res.json({ mensaje: 'Movimiento actualizado correctamente.', movimiento });
}

export async function eliminar(req, res) {
  await movimientosService.eliminarMovimiento(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Movimiento eliminado correctamente.' });
}