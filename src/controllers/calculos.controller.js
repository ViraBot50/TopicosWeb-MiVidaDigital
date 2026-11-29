// src/controllers/calculos.controller.js
import * as calculosService from '../services/calculos.service.js';
import { AVISO_FISCAL } from '../utils/calculo.js';
import { idNumerico } from '../utils/validaciones.js';

import { enviarCsv } from '../utils/csv.js';
import { hoyEnZona } from '../utils/fechas.js';
import { obtenerZonaHoraria } from '../services/perfil.service.js';

export async function exportarCsv(req, res) {
  const csv = await calculosService.exportarCalculosCsv(req.user.id, req.datos.query);
  enviarCsv(res, csv, 'calculos', hoyEnZona(await obtenerZonaHoraria(req.user.id)));
}

export async function listar(req, res) {
  res.json(await calculosService.listarCalculos(req.user.id, req.datos.query));
}

export async function simular(req, res) {
  const calculo = await calculosService.simularCalculo(req.user.id, req.datos.body);
  res.json({ calculo, guardado: false, aviso: AVISO_FISCAL });
}

export async function crear(req, res) {
  const calculo = await calculosService.crearCalculo(req.user.id, req.datos.body);
  res.status(201).json({ mensaje: 'Cálculo guardado correctamente.', calculo, guardado: true, aviso: AVISO_FISCAL });
}

export async function detalle(req, res) {
  const calculo = await calculosService.obtenerCalculo(req.user.id, idNumerico(req.params.id));
  res.json({ calculo, aviso: AVISO_FISCAL });
}

export async function eliminar(req, res) {
  await calculosService.eliminarCalculo(req.user.id, idNumerico(req.params.id));
  res.json({ mensaje: 'Cálculo eliminado correctamente.' });
}