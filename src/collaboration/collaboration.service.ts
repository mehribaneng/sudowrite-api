import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Database } from '@hocuspocus/extension-database';
import { Server } from '@hocuspocus/server';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { documents } from '../db/schema';
import { SAMPLE_TEXT } from '../documents/sample-text.constant';

@Injectable()
export class CollaborationService implements OnApplicationShutdown {
  private readonly server: Server;
  private started = false;

  constructor() {
    this.server = new Server({
      port: Number.parseInt(process.env.COLLABORATION_PORT ?? '1234', 10),
      extensions: [
        new Database({
          fetch: async ({ documentName }) => {
            const [document] = await db
              .select()
              .from(documents)
              .where(eq(documents.id, documentName))
              .limit(1);

            return document?.yjsState ?? null;
          },
          store: async ({ documentName, state }) => {
            await db
              .insert(documents)
              .values({ id: documentName, yjsState: Buffer.from(state) })
              .onConflictDoUpdate({
                target: documents.id,
                set: {
                  yjsState: Buffer.from(state),
                  updatedAt: new Date(),
                },
              });
          },
        }),
      ],
      onLoadDocument: async ({ document, documentName }) => {
        const [existing] = await db
          .select({ id: documents.id })
          .from(documents)
          .where(eq(documents.id, documentName))
          .limit(1);

        if (!existing && document.getText('content').length === 0) {
          document.getText('content').insert(0, SAMPLE_TEXT);
        }

        return document;
      },
    });
  }

  async start() {
    if (this.started) return;

    await this.server.listen();
    this.started = true;
  }

  async stop() {
    if (!this.started) return;

    await this.server.destroy();
    this.started = false;
  }

  async onApplicationShutdown() {
    await this.stop();
  }
}
