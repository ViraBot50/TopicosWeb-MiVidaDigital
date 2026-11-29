// src/routes/calculos.routes.js
import { Router } from 'express';
import * as controlador from '../controllers/calculos.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { calculoSchema, listarCalculosSchema, exportarCalculosSchema } from '../schemas/calculos.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarCalculosSchema, 'query'), controlador.listar);
router.get('/exportar.csv', validar(exportarCalculosSchema, 'query'), controlador.exportarCsv); // Nueva ruta para exportar calculos en formato CSV
router.post('/simular', validar(calculoSchema), controlador.simular);
router.post('/', validar(calculoSchema), controlador.crear);
router.get('/:id', controlador.detalle);
router.delete('/:id', controlador.eliminar);

export default router;