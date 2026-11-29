// src/routes/calendario.routes.js
import { Router } from 'express';
import * as controlador from '../controllers/calendario.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { calendarioSchema, proximosSchema } from '../schemas/calendario.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(calendarioSchema, 'query'), controlador.eventos);
router.get('/proximos', validar(proximosSchema, 'query'), controlador.proximos);

export default router;