-- ESSENZA: PROPOSTA DE ESQUEMA, AINDA NAO APLICADA.
-- NAO executar em producao antes de criar e vincular um NOVO projeto Lovable Cloud,
-- conferir as estruturas existentes e obter aprovacao da migration efetiva.
-- Arquivo de revisao propositalmente FORA de drizzle/migrations e supabase/migrations.
-- As permissoes abaixo consideram Supabase Auth no Lovable Cloud.
BEGIN;
CREATE SCHEMA IF NOT EXISTS essenza_private;
CREATE TABLE IF NOT EXISTS public.essenza_clinics (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) >= 2),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.essenza_memberships (
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id) ON DELETE RESTRICT,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
 role text NOT NULL CHECK (role IN ('admin','professional','reception')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (clinic_id,user_id)
);
CREATE TABLE IF NOT EXISTS public.essenza_patients (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id) ON DELETE RESTRICT,
 name text NOT NULL CHECK (length(trim(name)) >= 3),
 phone text NOT NULL DEFAULT '',
 email text NOT NULL DEFAULT '',
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(clinic_id,id)
);
CREATE INDEX IF NOT EXISTS essenza_patients_clinic_name ON public.essenza_patients(clinic_id,name);
CREATE TABLE IF NOT EXISTS public.essenza_procedures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id) ON DELETE RESTRICT,
 name text NOT NULL CHECK (length(trim(name)) >= 3),
 duration_minutes integer NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 5 AND 480),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(clinic_id,id)
);
CREATE TABLE IF NOT EXISTS public.essenza_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id) ON DELETE RESTRICT,
 patient_id uuid NOT NULL,
 title text NOT NULL CHECK(length(trim(title))>=3),
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','completed','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(clinic_id,id),
 FOREIGN KEY (clinic_id,patient_id) REFERENCES public.essenza_patients(clinic_id,id) ON DELETE RESTRICT
);
CREATE TABLE IF NOT EXISTS public.essenza_appointments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id) ON DELETE RESTRICT,
 patient_id uuid NOT NULL,
 procedure_id uuid NOT NULL,
 professional_id uuid NULL REFERENCES auth.users(id),
 scheduled_start timestamptz NOT NULL,
 scheduled_end timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','confirmed','checked_in','completed','cancelled','no_show')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(clinic_id,id),
 CHECK(scheduled_end > scheduled_start),
 FOREIGN KEY (clinic_id,patient_id) REFERENCES public.essenza_patients(clinic_id,id),
 FOREIGN KEY (clinic_id,procedure_id) REFERENCES public.essenza_procedures(clinic_id,id)
);
CREATE INDEX IF NOT EXISTS essenza_appointments_by_clinic_time ON public.essenza_appointments(clinic_id,scheduled_start);
-- A reserva sem sobreposicao simultanea sera implementada em transacao/RPC
-- com validacao de profissional, horario de funcionamento e bloqueios.
CREATE TABLE IF NOT EXISTS public.essenza_visits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id) ON DELETE RESTRICT,
 patient_id uuid NOT NULL,
 procedure_id uuid NOT NULL,
 plan_id uuid NULL,
 appointment_id uuid NULL,
 visit_date date NOT NULL DEFAULT CURRENT_DATE,
 stage integer NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 3),
 status text NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','paused','completed','cancelled')),
 data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(data)='object'),
 version integer NOT NULL DEFAULT 0 CHECK(version>=0),
 created_by uuid REFERENCES auth.users(id),
 started_at timestamptz NOT NULL DEFAULT now(),
 paused_at timestamptz,
 completed_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(clinic_id,id),
 FOREIGN KEY (clinic_id,patient_id) REFERENCES public.essenza_patients(clinic_id,id),
 FOREIGN KEY (clinic_id,procedure_id) REFERENCES public.essenza_procedures(clinic_id,id),
 FOREIGN KEY (clinic_id,plan_id) REFERENCES public.essenza_plans(clinic_id,id),
 FOREIGN KEY (clinic_id,appointment_id) REFERENCES public.essenza_appointments(clinic_id,id),
 CHECK(status <> 'completed' OR (stage=3 AND completed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS essenza_visits_patient_history ON public.essenza_visits(clinic_id,patient_id,started_at DESC);
CREATE TABLE IF NOT EXISTS public.essenza_visit_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL,
 patient_id uuid NOT NULL,
 visit_id uuid NOT NULL,
 event_type text NOT NULL,
 actor_id uuid REFERENCES auth.users(id),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 description text NOT NULL DEFAULT '',
 FOREIGN KEY (clinic_id,visit_id) REFERENCES public.essenza_visits(clinic_id,id),
 FOREIGN KEY (clinic_id,patient_id) REFERENCES public.essenza_patients(clinic_id,id)
);
CREATE INDEX IF NOT EXISTS essenza_event_history ON public.essenza_visit_events(clinic_id,patient_id,occurred_at DESC);
CREATE TABLE IF NOT EXISTS public.essenza_patient_portal_access (
 clinic_id uuid NOT NULL REFERENCES public.essenza_clinics(id),
 patient_id uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES auth.users(id),
 active boolean NOT NULL DEFAULT true,
 PRIMARY KEY(clinic_id,patient_id,user_id),
 FOREIGN KEY (clinic_id,patient_id) REFERENCES public.essenza_patients(clinic_id,id)
);
CREATE TABLE IF NOT EXISTS public.essenza_shared_updates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clinic_id uuid NOT NULL,
 patient_id uuid NOT NULL,
 visit_id uuid NOT NULL,
 summary text NOT NULL CHECK(length(trim(summary))>=8),
 published_by uuid REFERENCES auth.users(id),
 published_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (clinic_id,visit_id) REFERENCES public.essenza_visits(clinic_id,id),
 FOREIGN KEY (clinic_id,patient_id) REFERENCES public.essenza_patients(clinic_id,id)
);
-- Funcoes de verificacao de permissao: schema NAO exposto como Data API.
CREATE OR REPLACE FUNCTION essenza_private.staff_role(p_clinic uuid,p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS (
  SELECT 1 FROM public.essenza_memberships m
  WHERE m.clinic_id=p_clinic AND m.user_id=(SELECT auth.uid())
    AND m.active=true AND m.role=ANY(p_roles)
 );
$$;
CREATE OR REPLACE FUNCTION essenza_private.portal_owner(p_clinic uuid,p_patient uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS (
  SELECT 1 FROM public.essenza_patient_portal_access p
  WHERE p.clinic_id=p_clinic AND p.patient_id=p_patient
    AND p.user_id=(SELECT auth.uid()) AND p.active=true
 );
$$;
REVOKE ALL ON FUNCTION essenza_private.staff_role(uuid,text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION essenza_private.portal_owner(uuid,uuid) FROM PUBLIC;
GRANT USAGE ON SCHEMA essenza_private TO authenticated;
GRANT EXECUTE ON FUNCTION essenza_private.staff_role(uuid,text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION essenza_private.portal_owner(uuid,uuid) TO authenticated;

ALTER TABLE public.essenza_clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_procedures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_visit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_patient_portal_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essenza_shared_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY essenza_clinic_read ON public.essenza_clinics FOR SELECT TO authenticated
 USING (essenza_private.staff_role(id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_memberships_read ON public.essenza_memberships FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin']));
CREATE POLICY essenza_patient_read ON public.essenza_patients FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_patient_add ON public.essenza_patients FOR INSERT TO authenticated
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_patient_edit ON public.essenza_patients FOR UPDATE TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']))
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_procedure_read ON public.essenza_procedures FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_procedure_add ON public.essenza_procedures FOR INSERT TO authenticated
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_procedure_edit ON public.essenza_procedures FOR UPDATE TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']))
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_plan_read ON public.essenza_plans FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_plan_add ON public.essenza_plans FOR INSERT TO authenticated
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_plan_edit ON public.essenza_plans FOR UPDATE TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']))
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_appointment_read ON public.essenza_appointments FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_appointment_add ON public.essenza_appointments FOR INSERT TO authenticated
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_appointment_edit ON public.essenza_appointments FOR UPDATE TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']))
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional','reception']));
CREATE POLICY essenza_visit_read ON public.essenza_visits FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_visit_add ON public.essenza_visits FOR INSERT TO authenticated
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_visit_edit ON public.essenza_visits FOR UPDATE TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']))
 WITH CHECK (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
CREATE POLICY essenza_event_read ON public.essenza_visit_events FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']));
-- Eventos clinicos auditaveis: gravacao definitiva sera por RPC/trigger validado no backend.
-- Sem politica de INSERT/UPDATE/DELETE direto para clientes comuns.
CREATE POLICY essenza_shared_read ON public.essenza_shared_updates FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin','professional']) OR
        essenza_private.portal_owner(clinic_id,patient_id));
CREATE POLICY essenza_portal_access_read ON public.essenza_patient_portal_access FOR SELECT TO authenticated
 USING (essenza_private.staff_role(clinic_id,ARRAY['admin']) OR
        (user_id=(SELECT auth.uid()) AND active=true));
-- Publicacao de resumos SOMENTE por RPC transacional, ainda a implementar.
-- Sem INSERT/UPDATE/DELETE direto para clientes comuns.

GRANT SELECT ON public.essenza_clinics,public.essenza_memberships,public.essenza_patients,
 public.essenza_procedures,public.essenza_plans,public.essenza_appointments,
 public.essenza_visits,public.essenza_visit_events,public.essenza_patient_portal_access,
 public.essenza_shared_updates TO authenticated;
GRANT INSERT,UPDATE ON public.essenza_patients,public.essenza_procedures,
 public.essenza_plans,public.essenza_appointments,public.essenza_visits TO authenticated;
REVOKE ALL ON public.essenza_visit_events,public.essenza_shared_updates FROM anon;
COMMIT;
