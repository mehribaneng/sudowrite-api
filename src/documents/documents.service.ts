import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import * as Y from 'yjs';
import { db } from '../db';
import { documents } from '../db/schema';
import { SAMPLE_TEXT } from './sample-text.constant';

@Injectable()
export class DocumentsService {
  async bootstrapDocument(id: string, initialText?: string) {
    const [existing] = await db
      .select({ id: documents.id })
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (existing) {
      return { id, created: false };
    }

    const document = new Y.Doc();
    document.getText('content').insert(0, initialText ?? SAMPLE_TEXT);
    const state = Y.encodeStateAsUpdate(document);

    const inserted = await db
      .insert(documents)
      .values({ id, yjsState: Buffer.from(state) })
      .onConflictDoNothing({ target: documents.id })
      .returning({ id: documents.id });

    return { id, created: inserted.length > 0 };
  }
}
