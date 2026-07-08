import Decimal from 'decimal.js';

export const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'] as const;
export type Mes = typeof MESES[number];

export interface MetadataArchivo {
  archivo: string;
  hoja: string;
  cliente: string | null;
  legajo: string | null;
  periodo_fiscal: number | null;
  mes_liquidacion: number | null;
}

export interface AcumuladorMensual {
  clave: string;
  etiqueta_original: string;
  tipo_original: string | null;
  valores: Record<Mes, Decimal>;
  total: Decimal;
  fila_origen: number;
}

export interface LiquidacionNormalizada {
  metadata: MetadataArchivo;
  acumuladores: Record<string, AcumuladorMensual>;
  papel_trabajo: Record<string, Decimal>;
  papel_trabajo_mes: number | null;
  hojas_detectadas: string[];
  hojas_faltantes: string[];
  advertencias: string[];
  conceptos_no_reconocidos: string[];
}

export interface TramoEscala {
  tramo: number;
  minimo: Decimal;
  maximo: Decimal | null;
  importe_fijo: Decimal;
  porcentaje: Decimal;
}

export interface ResultadoValidacion {
  codigo: string;
  estado: string;
  detalle: string;
  [clave: string]: unknown;
}
