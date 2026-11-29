import { Router } from 'express';
import * as controlador from '../controllers/recordatorios.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import {
  actualizarRecordatorioSchema, crearRecordatorioSchema, listarRecordatoriosSchema,
} from '../schemas/recordatorios.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarRecordatoriosSchema, 'query'), controlador.listar);
router.post('/', validar(crearRecordatorioSchema), controlador.crear);
router.get('/:id', controlador.detalle);
router.patch('/:id', validar(actualizarRecordatorioSchema), controlador.actualizar);
router.delete('/:id', controlador.eliminar);

export default router;