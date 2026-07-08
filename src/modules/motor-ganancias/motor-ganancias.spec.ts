import fs from 'node:fs';import path from 'node:path';
import { D } from '../../common/decimal/decimal.util';
import { NormalizadorService } from '../normalizacion/normalizador.service';import { SheetjsExcelService } from '../excel/sheetjs-excel.service';
import { EscalaArt94Service } from './escala-art94.service';import { MotorGananciasService } from './motor-ganancias.service';import { DetectorSacService } from './detector-sac.service';import { ValidacionesService } from './validaciones.service';
describe('MotorGananciasService',()=>{const excel=new SheetjsExcelService(new NormalizadorService()),escala=new EscalaArt94Service(),motor=new MotorGananciasService(escala),detector=new DetectorSacService(),validaciones=new ValidacionesService();const cargar=async(n:string)=>excel.leer(fs.readFileSync(path.join(process.cwd(),'test','fixtures',n)),n);
 it('calcula Netser con Decimal y detecta SAC devengado',async()=>{const l=await cargar('Review_Netser_Legajo_67_062026.xlsx'),s=detector.detectar(l),c=motor.calcular(l);expect(s.modalidad).toBe('devengado');expect(c.retencion_calculada.toFixed(2)).toBe('343568.63');expect(c.diferencia_retencion.toFixed(2)).toBe('-0.01');expect(validaciones.ejecutar(l,s,c,D('.05')).map(v=>v.estado)).toEqual(['OK','OK','OK','OK']);});
 it('calcula Marinaro con SAC percibido',async()=>{const l=await cargar('Review_Marinaro_Legajo_1_062026.xlsx'),s=detector.detectar(l),c=motor.calcular(l);expect(s.modalidad).toBe('percibido');expect(c.retencion_calculada.toFixed(2)).toBe('3756685.99');});
 it('resuelve extremos de la escala sin usar number',()=>{expect(escala.buscar(D(0),2026,1).tramo).toBe(1);expect(escala.buscar(D('40000000'),2026,6).tramo).toBe(8);});
});
