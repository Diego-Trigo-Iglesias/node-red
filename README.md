# Piscinas y sensores: flujo de Node-RED

API HTTP de ejemplo para acuicultura, hecha con [Node-RED](https://nodered.org/). Genera lecturas **simuladas** de seis sensores (oxígeno, temperatura, pH, conductividad, turbidez y salinidad) cada 2 segundos y las sirve por piscina.

## Cómo usarlo

1. Abre tu Node-RED (por defecto, <http://localhost:1880>).
2. En el menú, elige **Import**, selecciona `nodered.json` y pulsa **Deploy**. Los sensores y las piscinas se inicializan solos.
3. Prueba un endpoint: `curl "http://localhost:1880/pool-detail?poolId=pool-uuid-1"`

## Endpoints

Todos son `GET` y devuelven JSON.

| Ruta | Qué devuelve |
| --- | --- |
| `/available-devices` | Todos los sensores con su última lectura |
| `/device-detail?name=oxygen` | Un sensor: `oxygen`, `temperature`, `ph`, `conductivity`, `turbidity` o `salinity` |
| `/available-pools` | Las piscinas y los identificadores de sus sensores |
| `/pool-detail?poolId=pool-uuid-1` | Una piscina con las lecturas de sus sensores |
| `/pool-devices?poolId=pool-uuid-1` | Solo las lecturas de los sensores de esa piscina |

Si falta el parámetro responden `400`; si no existe el sensor o la piscina, `404`.

## Seguridad

Los endpoints **no piden autenticación**. Antes de exponer Node-RED fuera de tu equipo, configura `httpNodeAuth` (endpoints) y `adminAuth` (editor) en su `settings.js`.

## Tests

`node --test` valida la estructura del JSON y ejecuta los nodos `function`, sin necesidad de Node-RED. GitHub Actions lo lanza en cada push y cada pull request.
