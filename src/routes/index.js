import { Router } from 'express';
import { verificar } from '../controllers/health.controller.js';
import archivosRoutes from './archivos.routes.js';
import calendarioRoutes from './calendario.routes.js';
import categoriasRoutes from './categorias.routes.js';
import documentosRoutes from './documentos.routes.js';
import driveRoutes from './drive.routes.js';
import etiquetasRoutes from './etiquetas.routes.js';
import notificacionesRoutes from './notificaciones.routes.js';
import perfilRoutes from './perfil.routes.js';
import recordatoriosRoutes from './recordatorios.routes.js';
import sessionRoutes from './session.routes.js';
import tareasRoutes from './tareas.routes.js';
import categoriasFinancierasRoutes from './categoriasFinancieras.routes.js';
import movimientosRoutes from './movimientos.routes.js';
import calculosRoutes from './calculos.routes.js';
import reglasImpuestosRoutes from './reglasImpuestos.routes.js';

const api = Router();

api.get('/health', verificar);
api.use('/session', sessionRoutes);
api.use('/drive', driveRoutes);
api.use('/perfil', perfilRoutes);
api.use('/categorias', categoriasRoutes);
api.use('/etiquetas', etiquetasRoutes);
api.use('/documentos', documentosRoutes);
api.use('/recordatorios', recordatoriosRoutes);
api.use('/notificaciones', notificacionesRoutes);
api.use('/calendario', calendarioRoutes);
api.use('/tareas', tareasRoutes);
api.use('/categorias-financieras', categoriasFinancierasRoutes);
api.use('/movimientos', movimientosRoutes);
api.use('/reglas-impuestos', reglasImpuestosRoutes);
api.use('/calculos', calculosRoutes);
api.use('/archivos', archivosRoutes);

export default api;