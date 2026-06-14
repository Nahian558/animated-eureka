DROP POLICY IF EXISTS "profiles authenticated read" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "profiles select own" ON public.profiles;

CREATE POLICY "profiles select own"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);