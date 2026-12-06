


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."broadcast_task_changes"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
    owner_id uuid;
begin

    if tg_op = 'DELETE' then
        owner_id := old.user_id;
    else
        owner_id := new.user_id;
    end if;

    perform realtime.send(
        '{}'::jsonb,
        'tasks_changed',
        'tasks:' || owner_id::text,
        true
    );

    return null;

end;
$$;


ALTER FUNCTION "public"."broadcast_task_changes"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_task_completion"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin

    if new.completed = true then

        insert into public.task_completion_events (
            user_id,
            task_id,
            completed_at
        )
        values (
            new.user_id,
            new.id,
            new.completed_at
        )
        on conflict (task_id) do nothing;

    end if;

    return new;

end;
$$;


ALTER FUNCTION "public"."record_task_completion"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_task_timestamps"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin

    new.updated_at := now();

    if new.completed = true then

        if tg_op = 'INSERT' then
            new.completed_at := now();

        elsif old.completed = false then
            new.completed_at := now();

        else
            new.completed_at := old.completed_at;
        end if;

    else
        new.completed_at := null;
    end if;

    return new;

end;
$$;


ALTER FUNCTION "public"."update_task_timestamps"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."subjects" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "colour" "text" DEFAULT 'lavender'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "subjects_colour_check" CHECK (("colour" = ANY (ARRAY['lavender'::"text", 'yellow'::"text", 'mint'::"text", 'pink'::"text", 'blue'::"text"]))),
    CONSTRAINT "subjects_name_check" CHECK ((("char_length"(TRIM(BOTH FROM "name")) >= 1) AND ("char_length"(TRIM(BOTH FROM "name")) <= 100)))
);


ALTER TABLE "public"."subjects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."task_completion_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "task_id" "uuid" NOT NULL,
    "completed_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."task_completion_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tasks" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "completed" boolean DEFAULT false NOT NULL,
    "completed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "description" "text",
    "due_date" "date",
    "subject_id" "uuid",
    CONSTRAINT "tasks_description_check" CHECK (("char_length"("description") <= 1000)),
    CONSTRAINT "tasks_title_check" CHECK ((("char_length"(TRIM(BOTH FROM "title")) >= 1) AND ("char_length"(TRIM(BOTH FROM "title")) <= 100)))
);


ALTER TABLE "public"."tasks" OWNER TO "postgres";


ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_user_id_id_key" UNIQUE ("user_id", "id");



ALTER TABLE ONLY "public"."task_completion_events"
    ADD CONSTRAINT "task_completion_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."task_completion_events"
    ADD CONSTRAINT "task_completion_events_task_id_key" UNIQUE ("task_id");



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_pkey" PRIMARY KEY ("id");



CREATE INDEX "completion_user_date_idx" ON "public"."task_completion_events" USING "btree" ("user_id", "completed_at" DESC);



CREATE INDEX "subjects_user_idx" ON "public"."subjects" USING "btree" ("user_id");



CREATE INDEX "tasks_subject_idx" ON "public"."tasks" USING "btree" ("user_id", "subject_id");



CREATE INDEX "tasks_user_created_idx" ON "public"."tasks" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "tasks_user_due_date_idx" ON "public"."tasks" USING "btree" ("user_id", "due_date");



CREATE INDEX "tasks_user_id_idx" ON "public"."tasks" USING "btree" ("user_id");



CREATE OR REPLACE TRIGGER "broadcast_completion_trigger" AFTER INSERT OR DELETE OR UPDATE ON "public"."task_completion_events" FOR EACH ROW EXECUTE FUNCTION "public"."broadcast_task_changes"();



CREATE OR REPLACE TRIGGER "broadcast_subjects_trigger" AFTER INSERT OR DELETE OR UPDATE ON "public"."subjects" FOR EACH ROW EXECUTE FUNCTION "public"."broadcast_task_changes"();



CREATE OR REPLACE TRIGGER "broadcast_tasks_trigger" AFTER INSERT OR DELETE OR UPDATE ON "public"."tasks" FOR EACH ROW EXECUTE FUNCTION "public"."broadcast_task_changes"();



CREATE OR REPLACE TRIGGER "record_completion_event" AFTER INSERT OR UPDATE ON "public"."tasks" FOR EACH ROW EXECUTE FUNCTION "public"."record_task_completion"();



CREATE OR REPLACE TRIGGER "set_task_timestamps" BEFORE INSERT OR UPDATE ON "public"."tasks" FOR EACH ROW EXECUTE FUNCTION "public"."update_task_timestamps"();



ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."task_completion_events"
    ADD CONSTRAINT "task_completion_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_subject_owner_fk" FOREIGN KEY ("user_id", "subject_id") REFERENCES "public"."subjects"("user_id", "id") ON DELETE SET NULL ("subject_id");



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Students can read their own completion history" ON "public"."task_completion_events" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Students can read their own tasks" ON "public"."tasks" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Students read their own subjects" ON "public"."subjects" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



ALTER TABLE "public"."subjects" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."task_completion_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tasks" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."broadcast_task_changes"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."record_task_completion"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."update_task_timestamps"() FROM PUBLIC;



GRANT ALL ON TABLE "public"."subjects" TO "service_role";
GRANT SELECT ON TABLE "public"."subjects" TO "authenticated";



GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."task_completion_events" TO "service_role";
GRANT SELECT ON TABLE "public"."task_completion_events" TO "authenticated";



GRANT ALL ON TABLE "public"."tasks" TO "service_role";
GRANT SELECT ON TABLE "public"."tasks" TO "authenticated";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







