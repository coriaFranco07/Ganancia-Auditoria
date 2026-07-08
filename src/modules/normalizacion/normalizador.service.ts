import { Injectable } from '@nestjs/common';
import { convertirNumero } from '../../common/decimal/decimal.util';

const ALIASES: Record<string, string[]> = {
  ganancia_no_imponible:['ganancia no imponible'], conyuge:['conyuge'], hijos:['hijos'], otras_cargas:['otras cargas'],
  deduccion_especial:['deduccion especial'], doceava_parte_art30:['12va parte deducciones art 30','12va parte art 30','doceava parte deducciones art 30'],
  sindicatos:['sindicatos'], inssjp:['ley 19 032 inssjp','ley 19032 inssjp','inssjp'], jubilacion_otras_empresas:['jubilacion otras empresas'],
  obra_social_otras_empresas:['obra social otras empresas'], jubilacion:['jubilacion'], aportes_obra_social:['aportes obra social','obra social'],
  primas_seguro:['primas de seguro'], remuneraciones_con_aporte:['total de remuneraciones con aporte','remuneraciones con aporte'],
  remuneraciones_sin_aporte:['total de remuneraciones sin aporte','remuneraciones sin aporte'], haberes_no_habituales:['haberes no habituales'],
  remuneraciones_otras_empresas:['total de remuneraciones otras empresas','remuneraciones otras empresas'], sac:['sac','sueldo anual complementario'],
  seguros_de_retiro:['seguros de retiro'], cuotas_asistenciales_otras_empresas:['cuotas asistenciales otras empresas'],
  gastos_sepelio_dc:['gastos de sepelio datos complementarios'], otros_gastos_dc:['otros gastos datos complementarios'],
  gastos_medicos_dc:['gastos medicos datos complementarios'], seguros_dc:['seguros datos complementarios','seguros dc'],
  gastos_corredores_viajes_comercio:['gastos estimados de corredores y viajes de comercio'], intereses_hipotecarios:['intereses hipotecarios'],
  servicios_domesticos:['servicios domesticos'], horas_exentas:['horas exentas'], horas_gravadas:['horas gravadas'], viaticos:['viaticos'], alquiler:['alquiler'],
  diferencia_art83_ley27743:['diferencia art 83 ley 27743','diferencia art83 ley27743'], ganancia_neta_fila35:['ganancia neta'],
  educacion:['educacion'], indumentaria:['indumentaria'], alquileres_10_inquilino:['alquileres 10 inquilino'],
  alquileres_10_propietario:['alquileres 10 propietario'], seguros_mixtos:['seguros mixtos'], gastos_medicos:['gastos medicos'],
  gastos_sepelio:['gastos de sepelio'], otras_deducciones:['otras deducciones'], donaciones:['donaciones'], pago_a_cuenta:['pago a cuenta'],
  retencion_practicada:['retencion'], pagaran:['pagaran'], impuesto_calculado:['impuesto calculado'], porcentaje_aplicado:['porcentaje'],
};

@Injectable()
export class NormalizadorService {
  private readonly mapa = Object.fromEntries(Object.entries(ALIASES).flatMap(([clave, aliases]) => aliases.map(alias => [this.normalizarTexto(alias), clave])));

  normalizarTexto(valor: unknown): string {
    return String(valor ?? '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  normalizarClave(valor: unknown): string | null { return this.mapa[this.normalizarTexto(valor)] ?? null; }
  convertirNumero(valor: unknown) { return convertirNumero(valor); }
}
