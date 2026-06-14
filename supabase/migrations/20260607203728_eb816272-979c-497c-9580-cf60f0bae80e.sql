-- 1) Restrict profiles SELECT to authenticated users only (was public, exposing phone)
DROP POLICY IF EXISTS "profiles public read" ON public.profiles;
CREATE POLICY "profiles authenticated read"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

REVOKE SELECT ON public.profiles FROM anon;

-- 2) Enforce NOT NULL on bookings.user_id so ownership checks can never be bypassed
UPDATE public.bookings SET user_id = '00000000-0000-0000-0000-000000000000'::uuid WHERE user_id IS NULL;
ALTER TABLE public.bookings ALTER COLUMN user_id SET NOT NULL;

-- 3) Lock down SECURITY DEFINER helpers
-- current_user_email is not needed by clients; revoke EXECUTE
REVOKE EXECUTE ON FUNCTION public.current_user_email() FROM anon, authenticated, public;

-- handle_new_user runs as an auth trigger only
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;

-- has_role is used inside RLS policies; keep it callable
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO anon, authenticated;