import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { extname } from 'node:path';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class AiService {
  private readonly transcriptionModel: string;
  private readonly editModel: string;

  constructor(
    private readonly http: HttpService,
    config: ConfigService,
  ) {
    this.transcriptionModel = config.get<string>(
      'OPENROUTER_TRANSCRIPTION_MODEL',
      'openai/whisper-large-v3',
    );
    this.editModel = config.get<string>(
      'OPENROUTER_EDIT_MODEL',
      'anthropic/claude-sonnet-4.6',
    );
  }

  async transcribe(file: Express.Multer.File): Promise<string> {
    if (!file) throw new BadRequestException('No audio file provided');

    const format = this.resolveAudioFormat(file);

    const response = await firstValueFrom(
      this.http.post<{ text: string }>('/audio/transcriptions', {
        model: this.transcriptionModel,
        input_audio: {
          data: file.buffer.toString('base64'),
          format,
        },
      }),
    );
    return response.data.text;
  }

  async applyEdit(content: string, instruction: string): Promise<string> {
    if (!content?.trim()) throw new BadRequestException('content is required');
    if (!instruction?.trim())
      throw new BadRequestException('instruction is required');

    const response = await firstValueFrom(
      this.http.post<{
        choices?: Array<{ message?: { content?: string } }>;
      }>('/chat/completions', {
        model: this.editModel,
        messages: [
          {
            role: 'system',
            content:
              'You are a prose editor. The user will give you a document and an editing instruction. Return ONLY the full edited document with the instruction applied. No commentary, no explanation, no markdown formatting. Just the edited text.',
          },
          {
            role: 'user',
            content: `Document:\n${content}\n\nInstruction: ${instruction}`,
          },
        ],
      }),
    );

    const edited = response.data.choices?.[0]?.message?.content?.trim();
    if (!edited) throw new Error('Empty response from edit model');

    return edited;
  }

  private resolveAudioFormat(file: Express.Multer.File): string {
    const ext = extname(file.originalname).replace('.', '').toLowerCase();
    if (ext) return ext === 'm4a' ? 'mp4' : ext;

    const subtype = file.mimetype?.split('/')[1]?.toLowerCase();
    if (subtype === 'x-m4a' || subtype === 'mp4') return 'mp4';
    if (subtype === 'mpeg') return 'mp3';
    return subtype ?? 'wav';
  }
}
