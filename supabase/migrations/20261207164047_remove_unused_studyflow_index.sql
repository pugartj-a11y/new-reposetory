-- The timestamp index is unnecessary for the app's per-user primary-key lookup.
drop index if exists public.studyflow_data_updated_at_idx;
