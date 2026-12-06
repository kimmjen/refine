-- SECURITY DEFINER 어드민 함수들은 함수 안에서 권한 확인을 하지 않는다.
-- Postgres는 새 함수의 EXECUTE를 PUBLIC에 기본 부여하고, Supabase는 public 스키마 함수를
-- /rest/v1/rpc 로 노출하므로 anon key만으로 admin_exec_sql 호출(= auth.users 등 전체 조회)이 가능했다.
-- API(/api/admin/*)는 service_role로 호출하므로 service_role에만 실행 권한을 남긴다.

REVOKE EXECUTE ON FUNCTION admin_exec_sql(text)   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_get_schema()     FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_get_functions()  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_get_triggers()   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_get_policies()   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION is_admin(uuid)         FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION admin_exec_sql(text)   TO service_role;
GRANT EXECUTE ON FUNCTION admin_get_schema()     TO service_role;
GRANT EXECUTE ON FUNCTION admin_get_functions()  TO service_role;
GRANT EXECUTE ON FUNCTION admin_get_triggers()   TO service_role;
GRANT EXECUTE ON FUNCTION admin_get_policies()   TO service_role;
GRANT EXECUTE ON FUNCTION is_admin(uuid)         TO service_role;
