// src/controllers/notificaciones.controller.js
import * as notificacionesService from '../services/notificaciones.service.js';
import { idNumerico } from '../utils/validaciones.js';

export async function listar(req, res) {
  res.json(await notificacionesService.listarNotificaciones(req.user.id, req.datos.query));
}

export async function contador(req, res) {
  res.json({ no_leidas: await notificacionesService.contarNoLeidas(req.user.id) });
}

export async function marcarLeida(req, res) {
  const notificacion = await notificacionesService.marcarLeida(req.user.id, idNumerico(req.params.id));
  res.json({ notificacion });
}

export async function leerTodas(req, res) {
  const marcadas = await notificacionesService.marcarTodasLeidas(req.user.id);
  res.json({ mensaje: 'Notificaciones marcadas como leídas.', marcadas });
}