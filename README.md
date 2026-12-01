# MiVida Digital

Plataforma web para la administración y organización de información personal. Permite gestionar documentos digitales, recordatorios, tareas, obligaciones fiscales y movimientos financieros desde un solo lugar.

Desarrollada con React y Vite, ofrece una interfaz moderna, dinámica y adaptable.

## Tecnologías utilizadas

- React 19
- Vite 8
- Tailwind CSS 4
- React Router DOM
- Lucide React
- Supabase para autenticación y gestión de sesiones.

## Funcionalidades implementadas

### Bóveda digital
- Visualización, carga y eliminación de documentos.
- Organización mediante categorías y etiquetas.
- Búsqueda y filtrado de documentos.
- Integración con Google Drive.
- Descarga de documentos.
- Gestión de etiquetas personalizadas.

### Recordatorios y calendario
- Creación, edición y eliminación de recordatorios.
- Visualización de recordatorios en un calendario mensual.
- Gestión de notificaciones.
- Seguimiento de fechas importantes.

### Gestión de tareas
- Creación, edición y eliminación de tareas.
- Control de estados y prioridades.
- Filtrado de actividades.
- Asociación de documentos.

### Calculadora fiscal
- Simulación de cálculos fiscales.
- Consulta de reglas fiscales.
- Historial de cálculos realizados.
- Filtros por periodo y año.
- Visualización de detalles.
- Exportación de resultados en CSV.

### Movimientos financieros
- Registro de ingresos y gastos.
- Administración de movimientos.
- Asociación opcional de comprobantes mediante documentos existentes.
- Descarga de comprobantes.
- Exportación de movimientos en CSV.

### Dashboard
- Resumen de documentos almacenados.
- Conteo de tareas pendientes y en progreso.
- Resumen de recordatorios activos.
- Consulta de cálculos fiscales realizados.
- Visualización de próximas tareas y recordatorios mediante datos del backend.

### Experiencia de usuario
- Interfaz adaptable a diferentes tamaños de pantalla.
- Soporte para tema claro y oscuro.
- Indicadores de carga en operaciones importantes.
- Mensajes para estados vacíos y errores.
- Navegación mediante menú lateral.

## Requisitos previos

- Node.js.
- npm.
- Backend de MiVida Digital en funcionamiento.

## Instalación

Clonar el repositorio:

    git clone https://github.com/ViraBot50/TopicosWeb-MiVidaDigital.git

Ingresar al directorio:

    cd TopicosWeb-MiVidaDigital

Instalar dependencias:

    npm install

## Ejecución en desarrollo

Iniciar el servidor de desarrollo:

    npm run dev

La aplicación estará disponible normalmente en:

    http://localhost:5173

## Compilación para producción

Generar la versión de producción:

    npm run build

Visualizar la compilación localmente:

    npm run preview

## Estructura general del proyecto

    src/
    ├── api/                 # Comunicación con el backend
    ├── auth/                # Autenticación y gestión de sesión
    ├── components/          # Componentes reutilizables
    ├── pages/               # Páginas principales
    ├── App.jsx              # Configuración de rutas
    └── main.jsx             # Punto de entrada

## Estado del desarrollo

El frontend cuenta con las funcionalidades correspondientes a los primeros cuatro días de desarrollo, además de mejoras de experiencia de usuario e integración de datos reales en el Dashboard.

El Día 5, correspondiente al perfil, información personal y configuración de cuenta, permanece pendiente de desarrollo.

## Proyecto académico

MiVida Digital es un proyecto desarrollado como parte de la asignatura de Tópicos Web.
