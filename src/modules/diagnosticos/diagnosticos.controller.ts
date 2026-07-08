import { Controller, Get } from '@nestjs/common';
import { AnalisisService } from '../analisis/analisis.service';
@Controller('diagnosticos')export class DiagnosticosController{constructor(private service:AnalisisService){}@Get('resumen')resumen(){return this.service.diagnosticos();}}
