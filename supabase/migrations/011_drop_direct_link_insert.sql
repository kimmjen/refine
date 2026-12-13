-- 링크 저장은 /api/save-shared-content(service_role)에서만 한다.
-- 클라이언트 직접 INSERT를 허용하면 anon key + 본인 JWT로 사용자당 링크 수 제한(MAX_LINKS_PER_USER)을 우회할 수 있다.
-- 앱 코드는 shared_links에 직접 insert하지 않으므로 정책 제거만으로 충분하다 (service_role은 RLS를 우회).
DROP POLICY IF EXISTS "Users can insert own links" ON shared_links;
