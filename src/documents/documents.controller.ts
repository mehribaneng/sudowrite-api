import { Body, Controller, Param, Put } from '@nestjs/common';
import { BootstrapDocumentDto } from './dto/bootstrap-document.dto';
import { DocumentsService } from './documents.service';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Put(':documentId')
  bootstrap(
    @Param('documentId') documentId: string,
    @Body() dto: BootstrapDocumentDto,
  ) {
    return this.documentsService.bootstrapDocument(documentId, dto.initialText);
  }
}
