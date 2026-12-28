-- These tables are accessed through the authenticated Next.js server and Prisma.
-- Supabase Auth uses the separate auth schema and is unaffected.
DO $$
DECLARE table_name TEXT;
DECLARE role_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'users', 'businesses', 'business_settings', 'leads', 'calls', 'conversations',
    'messages', 'booking_attempts', 'appointments', 'escalation_events', '_prisma_migrations'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', table_name);
    FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', table_name, role_name);
      END IF;
    END LOOP;
  END LOOP;
END $$;
