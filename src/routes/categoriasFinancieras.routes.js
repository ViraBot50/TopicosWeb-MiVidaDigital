// src/routes/categoriasFinancieras.routes.js
import { Router } from 'express';
import * as controlador from '../controllers/categoriasFinancieras.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import {
  actualizarCategoriaFinancieraSchema, crearCategoriaFinancieraSchema, listarCategoriasFinancierasSchema,
} from '../schemas/finanzas.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarCategoriasFinancierasSchema, 'query'), controlador.listar);
router.post('/', validar(crearCategoriaFinancieraSchema), controlador.crear);
router.patch('/:id', validar(actualizarCategoriaFinancieraSchema), controlador.actualizar);
router.delete('/:id', controlador.eliminar);

export default router;