// src/controllers/calendario.controller.js
import * as calendarioService from '../services/calendario.service.js';

export async function eventos(req, res) {
  res.json(await calendarioService.obtenerEventos(req.user.id, req.datos.query));
}

export async function proximos(req, res) {
  res.json(await calendarioService.proximosEventos(req.user.id, req.datos.query));
}