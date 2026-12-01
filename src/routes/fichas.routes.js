import { Router } from 'express';
import * as controlador from '../controllers/fichas.controller.js';
import { requiereAutenticacion } from '../middleware/auth.js';
import { validar } from '../middleware/validar.js';
import { actualizarFichaSchema, crearFichaSchema, listarFichasSchema } from '../schemas/fichas.schema.js';

const router = Router();
router.use(requiereAutenticacion());

router.get('/', validar(listarFichasSchema, 'query'), controlador.listar);
router.post('/', validar(crearFichaSchema), controlador.crear);
router.get('/:id', validar(listarFichasSchema, 'params'), controlador.detalle);
router.patch('/:id', validar(actualizarFichaSchema), controlador.actualizar);
router.delete('/:id', controlador.eliminar);

export default router;