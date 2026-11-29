// src/routes/reglasImpuestos.routes.js
import { Router } from 'express';
import * as controlador from '../controllers/reglasImpuestos.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { actualizarReglaSchema, crearReglaSchema, listarReglasSchema } from '../schemas/calculos.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarReglasSchema, 'query'), controlador.listar);
router.post('/', validar(crearReglaSchema), controlador.crear);
router.get('/:id', controlador.detalle);
router.patch('/:id', validar(actualizarReglaSchema), controlador.actualizar);
router.delete('/:id', controlador.eliminar);

export default router;