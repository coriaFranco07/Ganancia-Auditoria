import fs from 'node:fs';
import path from 'node:path';
import { NormalizadorService } from '../../src/modules/normalizacion/normalizador.service';
import { SheetjsExcelService } from '../../src/modules/excel/sheetjs-excel.service';
import { EscalaArt94Service } from '../../src/modules/motor-ganancias/escala-art94.service';
import { DetectorSacService } from '../../src/modules/motor-ganancias/detector-sac.service';
import { MotorGananciasService } from '../../src/modules/motor-ganancias/motor-ganancias.service';
import { ValidacionesService } from '../../src/modules/motor-ganancias/validaciones.service';
import { CatalogoValidacionesService } from '../../src/modules/motor-ganancias/catalogo-validaciones.service';
import { DetalleMensualService } from '../../src/modules/motor-ganancias/detalle-mensual.service';
import { SnapshotService } from '../../src/modules/motor-ganancias/snapshot.service';
import { ContextoComplementarioService } from '../../src/modules/contexto-complementario/contexto-complementario.service';
import { ReporteService } from '../../src/modules/motor-ganancias/reporte.service';

const CASOS:[string,string][]=[
 ['Review_Netser_Legajo_67_062026.xlsx','netser_062026.python.golden.json'],
 ['Review_Marinaro_Legajo_1_062026.xlsx','marinaro_062026.python.golden.json'],
 ['Review_CasoPrueba_Legajo_99_062026.xlsx','caso_prueba_error_062026.python.golden.json'],
 ['Review_CasoPrueba_Legajo_99_062026_CORRECTO.xlsx','caso_prueba_correcto_062026.python.golden.json'],
 ['Review_PruebaIntegral_Legajo_303_062026.xlsx','prueba_integral_303_062026.python.golden.json'],
 ['CMuniz_Legajo_180_M062026.xlsx','cmuniz_180_062026.python.golden.json'],
];

const normalizador=new NormalizadorService(),excel=new SheetjsExcelService(normalizador),escala=new EscalaArt94Service(),detector=new DetectorSacService(),motor=new MotorGananciasService(escala),validaciones=new ValidacionesService(),catalogo=new CatalogoValidacionesService(),detalle=new DetalleMensualService(motor,validaciones),snapshot=new SnapshotService(),contexto=new ContextoComplementarioService(),reporte=new ReporteService(detector,motor,validaciones,catalogo,detalle,snapshot,contexto);

function funcional(r:any){return{estado:r.estado,tipo_analisis:r.tipo_analisis,metadata:r.metadata,analisis_sac:r.analisis_sac,calculo:r.calculo,validaciones:r.validaciones,veredicto:r.veredicto,detalle_mensual:r.detalle_mensual,cobertura_validaciones:r.cobertura_validaciones,controles_tecnicos:r.controles_tecnicos};}

describe('Paridad funcional Python vs Node',()=>{
 it.each(CASOS)('%s conserva resultados a centavos',async(nombre,golden)=>{
   const buffer=fs.readFileSync(path.join(__dirname,'..','fixtures',nombre));
   const esperado=JSON.parse(fs.readFileSync(path.join(__dirname,golden),'utf8'));
   const liq=await excel.leer(buffer,nombre),actual=reporte.analizar(liq);
   expect(funcional(actual)).toEqual(funcional(esperado));
 });
});
