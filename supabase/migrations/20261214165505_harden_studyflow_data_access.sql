-- Applied to the linked Supabase project on 2026-12-14.
-- Restrict browser-client privileges and exclude anonymous sessions from user data.
REVOKE ALL ON TABLE public.studyflow_data FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.studyflow_data TO authenticated;

DROP POLICY IF EXISTS "Users can read their own StudyFlow data" ON public.studyflow_data;
CREATE POLICY "Users can read their own StudyFlow data"
ON public.studyflow_data FOR SELECT TO authenticated
USING (
  (SELECT auth.jwt() ->> 'is_anonymous') IS DISTINCT FROM 'true'
  AND (SELECT auth.uid()) = user_id
);

DROP POLICY IF EXISTS "Users can create their own StudyFlow data" ON public.studyflow_data;
CREATE POLICY "Users can create their own StudyFlow data"
ON public.studyflow_data FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.jwt() ->> 'is_anonymous') IS DISTINCT FROM 'true'
  AND (SELECT auth.uid()) = user_id
);

DROP POLICY IF EXISTS "Users can update their own StudyFlow data" ON public.studyflow_data;
CREATE POLICY "Users can update their own StudyFlow data"
ON public.studyflow_data FOR UPDATE TO authenticated
USING (
  (SELECT auth.jwt() ->> 'is_anonymous') IS DISTINCT FROM 'true'
  AND (SELECT auth.uid()) = user_id
)
WITH CHECK (
  (SELECT auth.jwt() ->> 'is_anonymous') IS DISTINCT FROM 'true'
  AND (SELECT auth.uid()) = user_id
);
