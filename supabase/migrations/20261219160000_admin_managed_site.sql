-- Admin dashboard: let signed-in users reach the write paths of the catalog
-- and site-content tables. Row Level Security still limits writes to admins
-- (policies products_admin_all and settings_admin_write).
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
