import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AiService } from './ai.service';
import { EditDto } from './dto/edit.dto';

const ACCEPTED_AUDIO_TYPES = [
  'audio/m4a',
  'audio/x-m4a',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/webm',
];
const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024;

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('transcribe')
  @UseInterceptors(
    FileInterceptor('audio', {
      limits: { fileSize: MAX_AUDIO_SIZE_BYTES },
      fileFilter: (_request, file, callback) => {
        if (ACCEPTED_AUDIO_TYPES.includes(file.mimetype)) {
          callback(null, true);
          return;
        }

        callback(
          new BadRequestException(`Unsupported audio type: ${file.mimetype}`),
          false,
        );
      },
    }),
  )
  async transcribe(@UploadedFile() file: Express.Multer.File) {
    const text = await this.aiService.transcribe(file);
    return { text };
  }

  @Post('edit')
  async edit(@Body() dto: EditDto) {
    const edited = await this.aiService.applyEdit(dto.content, dto.instruction);
    return { edited };
  }
}
