// src/routes/notificaciones.routes.js
import { Router } from 'express';
import * as controlador from '../controllers/notificaciones.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { listarNotificacionesSchema } from '../schemas/notificaciones.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarNotificacionesSchema, 'query'), controlador.listar);
router.get('/contador', controlador.contador);
router.post('/leer-todas', controlador.leerTodas);
router.patch('/:id/leida', controlador.marcarLeida);

export default router;