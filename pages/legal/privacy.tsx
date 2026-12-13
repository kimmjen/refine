import type { GetStaticProps } from 'next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import nextI18NextConfig from '@/next-i18next.config.js';
import LegalDocument, { type LegalSection } from '@/components/common/LegalDocument';
import { BUSINESS_INFO } from '@/lib/business-info';

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: await serverSideTranslations(locale ?? nextI18NextConfig.i18n.defaultLocale, ['common'], nextI18NextConfig),
});

// 실제 수집·처리 내역 기준으로 작성 (변경 시 코드와 함께 갱신):
// - 로그인: pages/api/auth/toss.ts(토스), Google OAuth(웹)  - 저장 데이터: shared_links, user_categories, link_images, Storage
// - 오류 기록: error_logs  - 기기 저장: localStorage 'refine-auth'(세션), 'theme'
// - 위탁/국외: Supabase(서울 리전), Vercel(호스팅), Google(로그인, Gemini AI 분류)
export default function PrivacyPolicyPage() {
  const b = BUSINESS_INFO;
  const owner = b.companyName || b.serviceName;

  const sections: LegalSection[] = [
    {
      title: '처리하는 개인정보 항목 및 수집 방법',
      body: (
        <>
          <ul>
            <li><b>토스 로그인 이용 시</b>: 토스 사용자 식별값(userKey), 이름 — 이용자가 토스 로그인에 동의하면 토스(주식회사 비바리퍼블리카)로부터 제공받습니다.</li>
            <li><b>Google 로그인 이용 시(웹)</b>: 이메일 주소, 이름, 프로필 사진 — 이용자가 Google 로그인에 동의하면 Google로부터 제공받습니다.</li>
            <li><b>서비스 이용 과정에서 이용자가 입력·저장하는 정보</b>: 저장한 링크의 주소(URL), 제목, 설명, 카테고리, 읽음 여부, 링크 미리보기 이미지</li>
            <li><b>자동으로 생성·수집되는 정보</b>: 서비스 오류 발생 시 오류 내용과 발생 화면 경로, 서비스 접속 기록(IP 주소 등 서버 접속 로그)</li>
          </ul>
          <p>회사는 주민등록번호, 결제정보 등 민감한 정보를 수집하지 않습니다.</p>
        </>
      ),
    },
    {
      title: '개인정보의 처리 목적',
      body: (
        <ul>
          <li>회원 식별 및 로그인 유지</li>
          <li>링크 저장·분류·조회 등 서비스 기능 제공</li>
          <li>서비스 오류 확인 및 개선, 부정 이용 방지</li>
          <li>이용자 문의 응대</li>
        </ul>
      ),
    },
    {
      title: '개인정보의 보유 및 이용 기간',
      body: (
        <>
          <p>회원 탈퇴 시까지 보유하며, 탈퇴하면 계정 정보, 저장한 링크·카테고리·설정, 업로드된 미리보기 이미지, 해당 회원의 오류 기록을 지체 없이 파기합니다.</p>
          <p>토스 앱에서 로그인 연결을 끊은 경우에도 같은 방법으로 파기합니다. 다만 관계 법령에 따라 보존할 필요가 있는 경우 해당 기간 동안 보관합니다.</p>
        </>
      ),
    },
    {
      title: '개인정보의 파기 절차 및 방법',
      body: <p>보유 기간이 끝나거나 처리 목적이 달성된 개인정보는 지체 없이 파기합니다. 전자적 파일 형태의 정보는 복구할 수 없는 방법으로 영구 삭제합니다.</p>,
    },
    {
      title: '개인정보의 제3자 제공',
      body: <p>회사는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 법령에 특별한 규정이 있는 경우는 예외로 합니다.</p>,
    },
    {
      title: '개인정보 처리 위탁 및 국외 이전',
      body: (
        <>
          <p>회사는 서비스 제공을 위해 아래와 같이 개인정보 처리를 위탁하고 있으며, 일부 수탁자는 국외에 있습니다. 개인정보는 서비스 이용 시 네트워크를 통해 전송되며, 보유 기간은 위 제3조와 같습니다.</p>
          <table>
            <thead>
              <tr><th>수탁자(국가)</th><th>위탁 업무</th><th>이전 항목</th></tr>
            </thead>
            <tbody>
              <tr><td>Supabase Inc.(미국 법인, 데이터 저장 위치: 대한민국 서울)</td><td>데이터베이스, 회원 인증, 이미지 저장</td><td>제1조의 전 항목</td></tr>
              <tr><td>Vercel Inc.(미국)</td><td>웹 서비스 호스팅 및 서버 처리</td><td>서비스 이용 중 전송되는 정보, 접속 기록</td></tr>
              <tr><td>Google LLC(미국)</td><td>Google 로그인(웹), AI 자동 분류 기능 이용 시 링크 분석</td><td>Google 계정 정보, AI 분류 시 링크 URL·제목·설명</td></tr>
            </tbody>
          </table>
          <p>국외 이전을 원하지 않는 경우 회원 탈퇴를 통해 거부할 수 있으나, 이 경우 서비스를 이용할 수 없습니다.</p>
        </>
      ),
    },
    {
      title: '이용자의 권리와 행사 방법',
      body: (
        <ul>
          <li>열람: 설정 &gt; 내보내기(JSON·CSV)에서 저장한 정보를 내려받을 수 있습니다.</li>
          <li>정정·삭제: 링크는 앱에서 직접 수정·삭제할 수 있고, 설정 &gt; 전체 삭제로 모두 지울 수 있습니다.</li>
          <li>처리 정지·탈퇴: 설정 &gt; 회원탈퇴에서 즉시 탈퇴할 수 있습니다.</li>
          <li>그 밖의 요청은 아래 개인정보 보호책임자에게 이메일로 하시면 지체 없이 조치합니다.</li>
        </ul>
      ),
    },
    {
      title: '개인정보의 안전성 확보 조치',
      body: (
        <ul>
          <li>모든 통신을 HTTPS로 암호화합니다.</li>
          <li>데이터베이스 행 단위 접근 제어로 이용자는 본인 정보에만 접근할 수 있습니다.</li>
          <li>관리자 권한을 최소한으로 부여하고 서버 비밀키를 분리해 관리합니다.</li>
        </ul>
      ),
    },
    {
      title: '기기에 저장되는 정보',
      body: <p>로그인 상태 유지와 화면 테마 설정을 위해 이용자 기기의 브라우저 저장소(localStorage)에 정보를 저장합니다. 광고나 행태 분석을 위한 쿠키·추적 도구는 사용하지 않습니다. 저장소를 삭제하면 로그아웃됩니다.</p>,
    },
    {
      title: '개인정보 보호책임자',
      body: (
        <ul>
          <li>성명: {b.representative || '(대표자)'}</li>
          <li>연락처: {b.email || '(이메일)'}</li>
        </ul>
      ),
    },
    {
      title: '권익침해 구제 방법',
      body: (
        <>
          <p>개인정보 침해에 대한 상담이나 피해 구제가 필요하면 아래 기관에 문의할 수 있습니다.</p>
          <ul>
            <li>개인정보분쟁조정위원회: 1833-6972 (www.kopico.go.kr)</li>
            <li>개인정보침해신고센터: 118 (privacy.kisa.or.kr)</li>
            <li>대검찰청: 1301 (www.spo.go.kr)</li>
            <li>경찰청: 182 (ecrm.police.go.kr)</li>
          </ul>
        </>
      ),
    },
    {
      title: '개인정보처리방침의 변경',
      body: <p>이 방침은 시행일부터 적용되며, 내용이 바뀌면 시행 7일 전부터 서비스 화면을 통해 알립니다.</p>,
    },
  ];

  return (
    <LegalDocument
      title="개인정보처리방침"
      intro={<p>{owner}(이하 &ldquo;회사&rdquo;)는 {b.serviceName} 서비스 이용자의 개인정보를 「개인정보 보호법」에 따라 보호하고, 관련 고충을 신속하게 처리하기 위해 다음과 같이 개인정보처리방침을 둡니다.</p>}
      sections={sections}
    />
  );
}
