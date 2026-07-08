# Backend Node · Auditoría de Ganancias

Migración NestJS/TypeScript del motor Python. Usa `decimal.js` para toda aritmética tributaria, SheetJS para lectura XLSX y Mongoose para snapshots inmutables.

## Requisitos

- Node.js 18.14.x (el `package.json` fija este contrato).
- MongoDB 6 o superior en `mongodb://localhost:27017/auditoria_ganancias`.

```powershell
Copy-Item .env.example .env
npm install
npm run build
npm test
npm run test:golden
npm run test:e2e
npm run start:dev
```

El backend escucha en `http://localhost:8001/api`. Los XLSX aceptados no requieren las once hojas del modelo extendido: el reporte actual de acumuladores produce `ANALISIS_BASICO` y los datos ausentes se explicitan.

Los golden de `test/golden/` provienen del backend Python, que sigue siendo el oráculo y rollback. No se debe regenerarlos sin aprobar el cambio en Python.
