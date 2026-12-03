# IA_para_peque-os_negocios
****************************HACKATHON********************************* 

ALQUICOLIBRÍ / HACKATHON UMB 2026 · Reto: 10  IA para pequeños negocios Unidad de Estudios Superiores Almoloya de Alquisiras · Universidad Mexiquense del Bicentenario

Este es un sistema web para que tiendas, papelerías, misceláneas y otros negocios pequeños de Almoloya de Alquisiras, Texcaltitlán y Sultepec, esto se realiza para que tenga una mejor administracion al hacer lo siguiente como lo es el resgitrar sus productos, ventas y gastos y todo esto se puede hacer desde el celular, computadora e incluso tabletas con el fin de que controlen su inventario y reciban reportes y recomendaciones de un asistente de IA por voz llamado "Asistente Ia" con la posibilidad de funcionar sin internet y poder instalarlo en equipos con pocos recursos tecnologicos.

Todos los datos de este repositorio son ficticios y están marcados como DATOS DE PRUEBA. "Abarrotes Doña Lupita" es un negocio inventado para la demostración como parte del prototipo final que posteriormente se llevara acabo. 

******************PROBLEMA ENCONTRADO Y A RESOLVER********************
Muchos negocios de la región llevan sus cuentas en un cuaderno o de memoria e incluso en programas obsoletos que solo administran cierta parte de del negocio. Al final de la semana no saben con certeza cuánto vendieron, cuánto gastaron ni qué producto conviene resurtir. SYNERBIZ convierte esos registros en información clara para decidir.

***********************FUNCIONES DEL PROYECTO*************************

FUNCIONES DESCRIPCION 

1° Productos Alta de productos con precio de venta, costo, existencia y mínimo.

2° Ventas Registro rápido de ventas (también por voz).

3° Gastos Registro de gastos por categoría (renta, luz, proveedor, etc.).

4° Inventario	Cada venta descuenta la existencia automáticamente y avisa cuando algo está por acabarse.

5° Reportes	Ventas por día, semana, mes y por producto.

6° Gráficas e indicadores	Ventas totales, gastos, utilidad bruta, ticket promedio y días de inventario.

7° Mayor movimiento	Ranking de los productos que más se venden.

8° Asistente "IA"	Responde por voz o texto y da recomendaciones basadas solo en los datos registrados.

*****************************HERRAMIENTAS UTULIZADAS********************************

*FRONTED *


HTML5	Estructura de las pantallas: Vender, Productos, Gastos, Reportes y Asistente.

CSS3	Diseño adaptable al celular (mobile first), botones grandes y alto contraste.
JavaScript (ES6+)	Lógica de la app, cálculos de indicadores y comunicación con el servidor.

Chart.js	Gráficas de ventas, gastos y productos de mayor movimiento.


PWA (Service Worker + Manifest)	Instalar la app en el celular y usarla con internet intermitente.

*BACKEND Y DATOS*

1° SQLite Base de datos ligera, sin servidor aparte.
2° API de un modelo de lenguaje (LLM) Solo redacta la respuesta de Colibrí a partir de los datos que el sistema ya calculó.

*HERRAMIENTAS DE TRABAJO EXTERNAS*
Git y GitHub (control de versiones) 
Visual Studio Code (editor) 
Cloude Code (IA)
