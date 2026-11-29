import { Router } from 'express';
import * as controlador from '../controllers/tareas.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import {
  actualizarTareaSchema, cambiarEstadoSchema, crearTareaSchema, listarTareasSchema,
} from '../schemas/tareas.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarTareasSchema, 'query'), controlador.listar);
router.post('/', validar(crearTareaSchema), controlador.crear);
router.get('/:id', controlador.detalle);
router.patch('/:id', validar(actualizarTareaSchema), controlador.actualizar);
router.patch('/:id/estado', validar(cambiarEstadoSchema), controlador.cambiarEstado);
router.delete('/:id', controlador.eliminar);

export default router;