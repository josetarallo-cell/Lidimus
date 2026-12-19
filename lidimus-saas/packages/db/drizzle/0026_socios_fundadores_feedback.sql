CREATE TABLE "relatorio_apontamentos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"avaliacao_id" uuid NOT NULL,
	"secao" text NOT NULL,
	"referencia" text,
	"valor_relatorio" jsonb,
	"categoria" text NOT NULL,
	"valor_correto" text NOT NULL,
	"trecho_documento" text,
	"impacto" text NOT NULL,
	"generaliza" text DEFAULT 'nao_sei' NOT NULL,
	"fundamento" text,
	"status" text DEFAULT 'novo' NOT NULL,
	"destino" text,
	"nota_interna" text,
	"ref_correcao" text,
	"resposta_ao_fundador" text,
	"triado_por" text,
	"resolvido_em" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "relatorio_avaliacoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid,
	"org_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"confianca" text,
	"tempo_poupado" text,
	"comentario" text,
	"contexto" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "socio_fundador_numero" integer;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "socio_fundador_desde" timestamp;--> statement-breakpoint
ALTER TABLE "relatorio_apontamentos" ADD CONSTRAINT "relatorio_apontamentos_avaliacao_id_relatorio_avaliacoes_id_fk" FOREIGN KEY ("avaliacao_id") REFERENCES "public"."relatorio_avaliacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relatorio_apontamentos" ADD CONSTRAINT "relatorio_apontamentos_triado_por_users_id_fk" FOREIGN KEY ("triado_por") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relatorio_avaliacoes" ADD CONSTRAINT "relatorio_avaliacoes_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relatorio_avaliacoes" ADD CONSTRAINT "relatorio_avaliacoes_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relatorio_avaliacoes" ADD CONSTRAINT "relatorio_avaliacoes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "relatorio_apontamentos_avaliacao_idx" ON "relatorio_apontamentos" USING btree ("avaliacao_id");--> statement-breakpoint
CREATE INDEX "relatorio_apontamentos_status_idx" ON "relatorio_apontamentos" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "relatorio_avaliacoes_job_user_idx" ON "relatorio_avaliacoes" USING btree ("job_id","user_id");--> statement-breakpoint
CREATE INDEX "relatorio_avaliacoes_org_idx" ON "relatorio_avaliacoes" USING btree ("org_id");--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_socio_fundador_numero_unique" UNIQUE("socio_fundador_numero");