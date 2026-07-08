import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { D, centavos } from '../../common/decimal/decimal.util';
import { TramoEscala } from './dominio';

export const ESCALA_ART94_2026_S1: TramoEscala[] = [
  {tramo:1,minimo:D('0'),maximo:D('3375056.00'),importe_fijo:D('0'),porcentaje:D('5')},
  {tramo:2,minimo:D('3375056.00'),maximo:D('6750113.00'),importe_fijo:D('168752.80'),porcentaje:D('9')},
  {tramo:3,minimo:D('6750113.00'),maximo:D('10125170.00'),importe_fijo:D('472508.73'),porcentaje:D('12')},
  {tramo:4,minimo:D('10125170.00'),maximo:D('13500227.00'),importe_fijo:D('877515.57'),porcentaje:D('15')},
  {tramo:5,minimo:D('13500203.10'),maximo:D('20250339.00'),importe_fijo:D('2375035.73'),porcentaje:D('27')},
  {tramo:6,minimo:D('20250339.00'),maximo:D('27000451.00'),importe_fijo:D('4199916.71'),porcentaje:D('30')},
  {tramo:7,minimo:D('27000451.00'),maximo:D('30375456.98'),importe_fijo:D('6224950.58'),porcentaje:D('32')},
  {tramo:8,minimo:D('30375456.98'),maximo:null,importe_fijo:D('7336360.37'),porcentaje:D('35')},
];

export class ErrorEscalaNoSoportada extends Error {}

@Injectable()
export class EscalaArt94Service {
  buscar(ganancia: Decimal, periodo: number, mes: number): TramoEscala {
    if(periodo!==2026||mes<1||mes>6) throw new ErrorEscalaNoSoportada('La escala Art. 94 disponible solo cubre el primer semestre de 2026');
    const tramo=ESCALA_ART94_2026_S1.find(t=>ganancia.gte(t.minimo)&&(t.maximo===null||ganancia.lt(t.maximo)));
    if(!tramo)throw new ErrorEscalaNoSoportada('La ganancia neta no pertenece a la escala documentada para este MVP');
    return tramo;
  }
  calcular(ganancia:Decimal,tramo:TramoEscala):Decimal{return centavos(tramo.importe_fijo.plus(ganancia.minus(tramo.minimo).mul(tramo.porcentaje).div(100)));}
}
