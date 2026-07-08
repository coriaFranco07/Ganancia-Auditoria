import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { D, numero } from '../../common/decimal/decimal.util';
import { CalculoGanancias } from './motor-ganancias.service';
import { LiquidacionNormalizada, MESES, ResultadoValidacion } from './dominio';

export const FILAS_REQUERIDAS:Record<string,string>={ganancia_neta_fila35:'ganancia_neta_fila35',retencion:'retencion_practicada',impuesto_calculado:'impuesto_calculado',porcentaje:'porcentaje_aplicado',sac:'sac',remuneraciones_con_aporte:'remuneraciones_con_aporte',ganancia_no_imponible:'ganancia_no_imponible',deduccion_especial:'deduccion_especial',doceava_parte_art30:'doceava_parte_art30'};
export const FILAS_OPCIONALES:Record<string,string>={jubilacion:'jubilacion',aportes_obra_social:'aportes_obra_social',inssjp:'inssjp',seguros_de_retiro:'seguros_de_retiro',seguros_dc:'seguros_dc',educacion:'educacion',alquileres_10_inquilino:'alquileres_10_inquilino',donaciones:'donaciones',otras_deducciones:'otras_deducciones'};

@Injectable()
export class ValidacionesService {
  validarEntrada(liq:LiquidacionNormalizada){const faltantes=Object.entries(FILAS_REQUERIDAS).filter(([,c])=>!liq.acumuladores[c]).map(([n])=>n);if(!liq.metadata.periodo_fiscal)faltantes.push('periodo_fiscal');if(!liq.metadata.mes_liquidacion||liq.metadata.mes_liquidacion<1||liq.metadata.mes_liquidacion>12)faltantes.push('mes_liquidacion');const opc=Object.entries(FILAS_OPCIONALES).filter(([,c])=>!liq.acumuladores[c]).map(([n])=>n);const advertencias=opc.length?[`Faltan filas opcionales recomendadas: ${opc.join(', ')}`]:[];return{es_procesable:!faltantes.length,estado:faltantes.length?'ERROR':advertencias.length?'ADVERTENCIA':'OK',datos_faltantes:faltantes,advertencias,detalle:faltantes.length?'El archivo no contiene todos los datos minimos del ANALISIS_BASICO.':advertencias.length?'La entrada es procesable, pero faltan conceptos opcionales que se computaran como cero.':'La entrada contiene todos los datos minimos y recomendados.'};}
  v6(liq:LiquidacionNormalizada,tol:Decimal):ResultadoValidacion{const claves=['ganancia_no_imponible','conyuge','hijos','otras_cargas','deduccion_especial','doceava_parte_art30'];const faltan=claves.filter(c=>!liq.acumuladores[c]);if(faltan.length)return{codigo:'V6_12VA_PARTE_ART30',estado:'ADVERTENCIA',detalle:`Faltan acumuladores para validar V6: ${faltan.join(', ')}`};const mes=liq.metadata.mes_liquidacion??0;const dif:string[]=[];for(const m of MESES.slice(0,mes)){const esperado=claves.slice(0,5).reduce((s,c)=>s.plus(liq.acumuladores[c].valores[m]??0),D(0)).div(12), informado=liq.acumuladores.doceava_parte_art30.valores[m]??D(0), d=informado.minus(esperado);if(d.abs().gt(tol))dif.push(`${m}: diferencia ${d.toFixed(2)}`);}return dif.length?{codigo:'V6_12VA_PARTE_ART30',estado:'ERROR',detalle:`La 12va parte no coincide en ${dif.join('; ')}`}:{codigo:'V6_12VA_PARTE_ART30',estado:'OK',detalle:'La 12va parte coincide con (ganancia no imponible + cargas de familia + deduccion especial) / 12 en todos los meses liquidados.'};}
  v8(sac:Record<string,any>):ResultadoValidacion{const modalidad=sac.modalidad??'indeterminado',confianza=sac.confianza??'baja';return{codigo:'V8_MODALIDAD_SAC',estado:['devengado','percibido'].includes(modalidad)&&confianza==='alta'?'OK':'ADVERTENCIA',detalle:`Modalidad ${modalidad}, confianza ${confianza}. ${sac.motivo??'Sin detalle de deteccion SAC.'}`};}
  conciliacion(c:CalculoGanancias,tol:Decimal):ResultadoValidacion{const d:Decimal=c.diferencia_retencion;if(c.retencion_calculada.lt(0)&&c.retencion_excel.abs().lte(tol))return{codigo:'V10_RETENCION',estado:'ADVERTENCIA',detalle:`La retencion de referencia es negativa y el Excel informa cero. Puede corresponder al modo compensar, pero el reporte actual no informa modo_saldo_favor; requiere verificacion. Saldo de referencia ${c.retencion_calculada.toFixed(2)}.`};if(d.abs().lte(tol))return{codigo:'V10_RETENCION',estado:'OK',detalle:`La retencion calculada coincide con el Excel dentro de la tolerancia; diferencia ${d.toFixed(2)}.`};return{codigo:'V10_RETENCION',estado:'ERROR',detalle:`La retencion calculada difiere del Excel por ${d.toFixed(2)}.`};}
  tope(liq:LiquidacionNormalizada,c:CalculoGanancias):ResultadoValidacion{const mes=liq.metadata.mes_liquidacion??0,a=liq.acumuladores.remuneraciones_con_aporte, bruto=a&&mes?a.valores[MESES[mes-1]]:undefined;if(!bruto||bruto.lte(0))return{codigo:'V11_TOPE_LCT_35',estado:'NO_EVALUADA',detalle:'No se pudo evaluar el Tope LCT 35% porque el Excel/backend no informa el bruto mensual necesario.',retencion_calculada:numero(c.retencion_calculada)};const tope=bruto.mul('0.35').toDecimalPlaces(2),ex=Decimal.max(c.retencion_calculada.minus(tope),0);return{codigo:'V11_TOPE_LCT_35',estado:ex.gt(0)?'ADVERTENCIA':'OK',detalle:ex.gt(0)?'La retencion calculada supera el 35% del bruto mensual. El excedente deberia quedar pendiente para meses siguientes segun el control LCT 35%.':'La retencion calculada no supera el 35% del bruto mensual.',bruto_mensual:numero(bruto),tope_35:numero(tope),retencion_calculada:numero(c.retencion_calculada),excedente_sobre_tope:numero(ex)};}
  ejecutar(liq: LiquidacionNormalizada, sac: Record<string, any>, c: CalculoGanancias, tol: Decimal) {
    return [
      this.v6(liq, tol),
      this.v8(sac),
      this.v4(liq, c, tol),
      this.conciliacion(c, tol),
      this.tope(liq, c),
    ].filter((v): v is ResultadoValidacion => v !== null);
  }
  veredicto(v: ResultadoValidacion[]) {
    const estados = new Set(
      v
        .filter(x => !['V11_TOPE_LCT_35', 'V4_ESCALA_ART94'].includes(x.codigo))
        .map(x => x.estado),
    );

    return estados.has('ERROR')
      ? 'CON_ERRORES_CRITICOS'
      : estados.has('ADVERTENCIA')
        ? 'CON_HALLAZGOS_MENORES'
        : v.some(x => x.estado === 'ADVERTENCIA')
          ? 'CON_HALLAZGOS_MENORES'
          : 'CORRECTO';
  }
  v4(liq: LiquidacionNormalizada, c: CalculoGanancias, tol: Decimal): ResultadoValidacion | null {
    const p = liq.papel_trabajo ?? {};
    const campos = ['escala_minimo_tramo', 'porcentaje_tramo', 'importe_fijo_tramo'];
    const faltantes = campos.filter(k => !p[k]);

    if (faltantes.length) {
      return null;
    }

    const t = c.tramo_escala;
    const diffs: string[] = [];

    const minimo = p.escala_minimo_tramo;
    const porcentaje = p.porcentaje_tramo;
    const fijo = p.importe_fijo_tramo;
    const sobre = p.sobre_diferencia;
    const impuesto = p.impuesto_determinado;
    const pagos = p.pagos_anteriores;
    const retencion = p.retencion_del_mes;

    if (minimo.minus(t.minimo).abs().gt(tol)) {
      diffs.push(`minimo Excel ${minimo.toFixed(2)} vs referencia ${t.minimo.toFixed(2)}`);
    }

    if (porcentaje.minus(t.porcentaje).abs().gt(tol)) {
      diffs.push(`porcentaje Excel ${porcentaje.toFixed(2)}% vs referencia ${t.porcentaje.toFixed(2)}%`);
    }

    if (fijo.minus(t.importe_fijo).abs().gt(tol)) {
      diffs.push(`importe fijo Excel ${fijo.toFixed(2)} vs referencia ${t.importe_fijo.toFixed(2)}`);
    }

    if (!diffs.length) {
      return {
        codigo: 'V4_ESCALA_ART94',
        estado: 'OK',
        detalle: 'La escala Art. 94 declarada en el papel de trabajo coincide con la escala de referencia parametrizada.',
        tramo_referencia: t.tramo,
        escala_referencia: {
          minimo: numero(t.minimo),
          maximo: t.maximo ? numero(t.maximo) : null,
          importe_fijo: numero(t.importe_fijo),
          porcentaje: numero(t.porcentaje),
        },
        escala_papel: {
          minimo: numero(minimo),
          importe_fijo: numero(fijo),
          porcentaje: numero(porcentaje),
        },
      };
    }

    return {
      codigo: 'V4_ESCALA_ART94',
      estado: 'ADVERTENCIA',
      severidad: 'ALTA',
      requiere_confirmacion_normativa: true,
      tipo_hallazgo: 'ESCALA_EXCEL_DISTINTA_A_ESCALA_REFERENCIA',
      detalle: `La escala Art. 94 del papel de trabajo difiere de ART94_2026_S1_SPEC2_REFERENCIA: ${diffs.join('; ')}. No se modifica el motor hasta confirmar cual escala es oficial.`,
      ganancia_neta_base: numero(c.ganancia_neta_base),
      tramo_referencia: t.tramo,
      escala_referencia: {
        minimo: numero(t.minimo),
        maximo: t.maximo ? numero(t.maximo) : null,
        importe_fijo: numero(t.importe_fijo),
        porcentaje: numero(t.porcentaje),
        excedente_sobre_minimo: numero(c.ganancia_neta_base.minus(t.minimo)),
      },
      escala_papel: {
        minimo: numero(minimo),
        importe_fijo: numero(fijo),
        porcentaje: numero(porcentaje),
        sobre_diferencia: sobre ? numero(sobre) : null,
        impuesto_determinado: impuesto ? numero(impuesto) : null,
        pagos_anteriores: pagos ? numero(pagos) : null,
        retencion_del_mes: retencion ? numero(retencion) : null,
      },
      diferencia_impuesto: impuesto ? numero(c.impuesto_determinado_calculado.minus(impuesto)) : null,
      diferencia_retencion_papel_vs_referencia: retencion ? numero(c.retencion_calculada.minus(retencion)) : null,
    };
  }
}
