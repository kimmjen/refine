# Refine 프로젝트 세팅 및 연동 가이드

본 문서는 Refine 프로젝트의 초기 환경 세팅, Supabase (DB & Storage) 구성, Google OAuth 연동 및 자주 발생하는 에러 트러블슈팅 방법을 정리한 가이드입니다.

---

## 1. 초기 개발 환경 세팅

### 1.1 패키지 설치
Node.js 20+ 및 `pnpm`을 권장합니다.
```bash
pnpm install
```

### 1.2 환경 변수 설정 (`.env.local`)
프로젝트 루트에 `.env.local` 파일을 생성하고 아래 항목들을 설정합니다:
```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-public-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-secret-key>

# Google Gemini AI (요약 및 자동 태깅용)
GEMINI_API_KEY=<your-gemini-api-key>
```

---

## 2. Supabase 데이터베이스 & 스토리지 세팅

### 2.1 DB 마이그레이션 적용
Supabase 대시보드의 **SQL Editor**에서 `supabase/migrations/` 폴더 내의 스크립트들을 순서대로 실행하거나, CLI/psql을 통해 일괄 실행합니다.

```bash
# psql을 이용한 직접 마이그레이션 실행 예시
export PGPASSWORD="<your-db-password>"
PGHOST="aws-0-<region>.pooler.supabase.com"
PGPORT=6543
PGUSER="postgres.<project-ref>"
PGDATABASE="postgres"

for file in $(ls supabase/migrations/*.sql | sort); do
  psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" -f "$file"
done
```

#### 생성되는 주요 테이블 (총 8개)
* `shared_links`: 링크 기본 정보 및 읽음 상태, 사용자 ID
* `link_metadata`: AI 요약, 태그, 제목, 설명 메타데이터
* `link_images`: OG 이미지 및 첨부 이미지 URL/스토리지 경로
* `user_categories`: 사용자 정의 카테고리
* `user_settings`: 사용자 환경설정
* `ai_settings`: AI 모델 및 프롬프트 설정
* `admin_users`: 관리자 권한 테이블
* `error_logs`: 시스템 에러 로깅

---

### 2.2 Storage 버킷 (`shared_links`) 생성
링크의 OG 이미지 캐시 보관을 위해 `shared_links` 버킷을 생성하고 공개(Public) 정책을 설정해야 합니다.

**SQL Editor 실행 쿼리:**
```sql
-- shared_links 버킷 생성 (공개)
INSERT INTO storage.buckets (id, name, public)
VALUES ('shared_links', 'shared_links', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 공개 읽기 정책 설정
CREATE POLICY "Public Access to shared_links"
ON storage.objects FOR SELECT
USING (bucket_id = 'shared_links');
```

---

## 3. Google OAuth 인증 연동 가이드

Refine은 Supabase Auth의 Google OAuth 2.0을 사용합니다.

### 3.1 Google Cloud Console 설정
1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) 이동
2. **`+ 사용자 인증 정보 만들기` → `OAuth 클라이언트 ID`** 클릭
3. **애플리케이션 유형**: `웹 애플리케이션`
4. **승인된 리디렉션 URI**에 Supabase Callback URL 추가:
   ```
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
5. 생성 후 **클라이언트 ID**와 **클라이언트 보안 비밀(Client Secret)** 복사

### 3.2 Supabase Auth Provider 설정
1. [Supabase Dashboard → Authentication → Providers](https://supabase.com/dashboard) 이동
2. **`Google`** 항목 선택 후 **`Enable Sign in with Google`** 켜기
3. **`Client IDs`**: Google Cloud에서 발급받은 클라이언트 ID 입력
4. **`Client Secret (for OAuth)`**: Google Cloud의 클라이언트 보안 비밀번호 입력
5. 하단 **`Save`** 클릭

### 3.3 Supabase URL Configuration 설정
1. [Supabase Dashboard → Authentication → URL Configuration](https://supabase.com/dashboard) 이동
2. **Site URL**: `http://localhost:3000` (배포 시 운영 도메인)
3. **Redirect URLs**에 로컬 개발용 URI 추가:
   * `http://localhost:3000/**`
   * `http://localhost:3001/**` (포트 변경 시 대비)

---

## 4. 트러블슈팅 가이드 (자주 발생하는 에러)

### Q1. `Unsupported provider: provider is not enabled`
* **원인**: Supabase 대시보드에서 Google Provider 스위치가 꺼져 있거나 저장이 안 된 상태입니다.
* **해결**: [Authentication → Providers → Google](https://supabase.com/dashboard)에서 **Enable** 토글을 켜고 `Save`를 완료해 주세요.

### Q2. `Unable to exchange external code: 4/0A...`
* **원인**: Google OAuth 인증 후 Supabase가 토큰 교환을 진행할 때 Google에서 거부된 경우입니다.
* **해결 체크리스트**:
  1. **Client Secret 확인**: Supabase에 입력한 Client Secret에 오타나 앞뒤 공백이 없는지 확인하고 재입력합니다.
  2. **Callback URL 확인**: Google Cloud Console의 "승인된 리디렉션 URI"에 `https://<ref>.supabase.co/auth/v1/callback`이 정확히 입력되어 있는지 확인합니다.
  3. **OAuth 동의 화면 상태**: Google Cloud Console에서 앱이 "테스트" 상태라면 [OAuth 동의 화면]의 **테스트 사용자 목록에 로그인할 본인 Google 계정 이메일**이 등록되어 있어야 합니다.

### Q3. `StorageApiError: Service for this project is restricted due to exceed_storage_size_quota (Status 402)`
* **원인**: Supabase 무료 티어 저장공간(1GB)을 초과하여 프로젝트 전체 API 접근이 일시 제한된 경우입니다.
* **특징**: Refine의 스토리지 파일은 크롤링된 OG 이미지 캐시이므로, DB의 `original_url`이 살아있어 파일이 유실되어도 서비스 동작에는 문제가 없습니다.
* **해결**: Supabase 대시보드의 Storage 버킷에서 불필요한 이미지 파일을 삭제하거나, 새로운 무료 프로젝트를 생성하여 세팅합니다.

---

## 5. 실행 및 검증

```bash
# 단위 테스트 실행 (총 82개 테스트)
pnpm test

# 로컬 개발 서버 실행
pnpm dev
```
브라우저에서 `http://localhost:3000` (또는 `http://localhost:3001`) 접속 후 Google 로그인 및 링크 저장 기능을 테스트합니다.
