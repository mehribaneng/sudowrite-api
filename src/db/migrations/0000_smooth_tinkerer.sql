CREATE TABLE "documents" (
	"id" text PRIMARY KEY NOT NULL,
	"yjs_state" "bytea" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
