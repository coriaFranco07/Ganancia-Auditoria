import { Injectable } from '@nestjs/common';
import { D, numero } from '../../common/decimal/decimal.util';
import { ContextoComplementarioService } from '../contexto-complementario/contexto-complementario.service';
import { LiquidacionNormalizada } from './dominio';
import { ESCALA_ART94_2026_S1, ErrorEscalaNoSoportada } from './escala-art94.service';
import { CatalogoValidacionesService } from './catalogo-validaciones.service';
import { DetalleMensualService } from './detalle-mensual.service';
import { DetectorSacService } from './detector-sac.service';
import { MotorGananciasService } from './motor-ganancias.service';
import { SnapshotService } from './snapshot.service';
import { ValidacionesService } from './validaciones.service';

@Injectable()
export class ReporteService{
 constructor(private detector:DetectorSacService,private motor:MotorGananciasService,private validaciones:ValidacionesService,private catalogo:CatalogoValidacionesService,private detalle:DetalleMensualService,private snapshot:SnapshotService,private contexto:ContextoComplementarioService){}
 analizar(liq:LiquidacionNormalizada,contexto?:any){const tol=D(process.env.TOLERANCIA_REDONDEO??'0.05'),entrada=this.validaciones.validarEntrada(liq),sac=this.detector.detectar(liq,tol),metadata={...liq.metadata};let reporte:any;if(!entrada.es_procesable){reporte={estado:'no_procesable',tipo_analisis:'ANALISIS_BASICO',metadata,analisis_sac:this.resumenSac(sac),contexto_normativo:this.normativa(),datos_faltantes:entrada.datos_faltantes,advertencias:entrada.advertencias,motivo:entrada.detalle,validacion_entrada:entrada,validaciones:[],cobertura_validaciones:this.catalogo.cobertura([]),controles_tecnicos:[]};reporte.detalle_mensual=this.detalle.generar(liq,sac,false,tol);}else try{const c=this.motor.calcular(liq),vs=this.validaciones.ejecutar(liq,sac,c,tol);reporte={estado:'analisis_completado',tipo_analisis:'ANALISIS_BASICO',metadata,analisis_sac:this.resumenSac(sac),calculo:this.motor.serializar(c),contexto_normativo:this.normativa(),validaciones:vs,cobertura_validaciones:this.catalogo.cobertura(vs),controles_tecnicos:this.catalogo.controles(vs),veredicto:this.validaciones.veredicto(vs)};reporte.detalle_mensual=this.detalle.generar(liq,sac,true,tol);}catch(e){if(!(e instanceof ErrorEscalaNoSoportada))throw e;reporte={estado:'analisis_no_soportado',tipo_analisis:'ANALISIS_BASICO',metadata,analisis_sac:this.resumenSac(sac),contexto_normativo:this.normativa(),motivo:'Escala Art. 94 no cargada para este tramo.',datos_faltantes:['escala_art_94'],detalle_tecnico:e.message,validacion_entrada:entrada,validaciones:[],cobertura_validaciones:this.catalogo.cobertura([]),controles_tecnicos:[]};reporte.detalle_mensual=this.detalle.generar(liq,sac,true,tol);}reporte.hojas_detectadas=liq.hojas_detectadas;this.snapshot.agregar(reporte);this.contexto.aplicar(reporte,contexto);delete reporte.hojas_detectadas;return reporte;}
 private resumenSac(s:any){return{modalidad:s.modalidad,confianza:s.confianza,motivo:s.motivo,advertencias:s.advertencias};}
 private normativa(){return{periodo_fiscal:2026,vigencia_desde:'2026-01-01',vigencia_hasta:'2026-06-30',fuente:'spec2-controlador-ganancias-4ta.md - Anexo A',estado_validacion:'PENDIENTE_VALIDACION_NORMATIVA',es_oficial:false,advertencia:'Valores tomados de spec2. Validar contra normativa oficial antes de produccion.',escala_art94:ESCALA_ART94_2026_S1.map(t=>({tramo:t.tramo,minimo:numero(t.minimo),maximo:t.maximo?numero(t.maximo):null,importe_fijo:numero(t.importe_fijo),porcentaje:numero(t.porcentaje)}))};}
}
