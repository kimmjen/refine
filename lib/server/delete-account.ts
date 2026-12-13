/**
 * 서버 전용 — 회원탈퇴 / 토스 연결 끊기 공통: 사용자의 데이터와 계정을 파기한다.
 * FK CASCADE에만 기대지 않고 명시적으로 지운다 (운영 DB 스키마가 마이그레이션과 다를 수 있음).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export async function deleteUserAccount(supabase: SupabaseClient, userId: string): Promise<void> {
  const { data: links, error: linksError } = await supabase
    .from('shared_links')
    .select('id')
    .eq('user_id', userId);
  if (linksError) throw linksError;

  const linkIds = (links || []).map((l) => l.id);
  if (linkIds.length > 0) {
    // Storage에 업로드된 OG 이미지 (DB row가 사라지면 경로를 잃으므로 먼저 지움)
    const { data: images } = await supabase
      .from('link_images')
      .select('storage_path')
      .in('link_id', linkIds);
    const paths = (images || []).map((i) => i.storage_path).filter((p): p is string => !!p);
    if (paths.length > 0) {
      const { error } = await supabase.storage.from('shared_links').remove(paths);
      if (error) console.warn('Account deletion: storage cleanup failed:', error);
    }
  }

  // link_metadata / link_images는 shared_links FK CASCADE로,
  // ai_settings / user_settings / admin_users는 CREATE TABLE 시점부터 auth.users CASCADE라 deleteUser로 삭제됨
  // error_logs는 FK가 SET NULL이라 계정 삭제만으로는 남으므로 직접 삭제 (개인정보처리방침 제3조)
  for (const table of ['shared_links', 'user_categories', 'error_logs']) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId);
    if (error) throw new Error(`Failed to delete ${table}: ${error.message}`);
  }

  const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
  if (deleteError) throw deleteError;
}
