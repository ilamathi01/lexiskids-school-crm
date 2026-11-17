CREATE TABLE public.student_profiles (
 owner_id uuid NOT NULL DEFAULT auth.uid(),
 student_id text NOT NULL,
 details jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (owner_id, student_id)
);
GRANT SELECT, INSERT, UPDATE ON public.student_profiles TO authenticated;
GRANT ALL ON public.student_profiles TO service_role;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY student_profiles_read ON public.student_profiles FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
CREATE POLICY student_profiles_insert ON public.student_profiles FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY student_profiles_update ON public.student_profiles FOR UPDATE TO authenticated USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE TABLE public.student_documents (
 owner_id uuid NOT NULL DEFAULT auth.uid(),
 student_id text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('aadhaar','birth','photo','guardian','other')),
 file_name text NOT NULL,
 file_path text NOT NULL,
 content_type text NOT NULL CHECK (content_type IN ('application/pdf','image/jpeg','image/png')),
 file_size integer NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
 uploaded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (owner_id, student_id, kind),
 FOREIGN KEY (owner_id, student_id) REFERENCES public.student_profiles(owner_id, student_id),
 CHECK (split_part(file_path,'/',1) = owner_id::text AND split_part(file_path,'/',2) = student_id)
);
GRANT SELECT, INSERT, UPDATE ON public.student_documents TO authenticated;
GRANT ALL ON public.student_documents TO service_role;
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY student_documents_read ON public.student_documents FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
CREATE POLICY student_documents_insert ON public.student_documents FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY student_documents_update ON public.student_documents FOR UPDATE TO authenticated USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY student_files_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'student-documents' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY student_files_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'student-documents' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text AND lower(storage.extension(name)) IN ('pdf','jpg','jpeg','png'));
CREATE POLICY student_files_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'student-documents' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);