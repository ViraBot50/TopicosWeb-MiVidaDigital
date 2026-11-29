// src/routes/movimientos.routes.js
import { Router } from 'express';
import * as controlador from '../controllers/movimientos.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import {
  actualizarMovimientoSchema, crearMovimientoSchema, exportarMovimientosSchema, listarMovimientosSchema,
} from '../schemas/finanzas.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarMovimientosSchema, 'query'), controlador.listar);
router.get('/exportar.csv', validar(exportarMovimientosSchema, 'query'), controlador.exportarCsv); // Nueva ruta para exportar movimientos en formato CSV
router.post('/', validar(crearMovimientoSchema), controlador.crear);
router.get('/:id', controlador.detalle);
router.patch('/:id', validar(actualizarMovimientoSchema), controlador.actualizar);
router.delete('/:id', controlador.eliminar);

export default router;