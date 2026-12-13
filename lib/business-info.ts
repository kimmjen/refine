/**
 * 사업자 정보 — 이용약관, 개인정보처리방침, 설정 화면 하단에 표시된다.
 * 값이 비어 있으면 해당 줄은 화면에 나오지 않는다. 사업자등록증과 똑같이 적을 것.
 */
export const BUSINESS_INFO = {
  serviceName: 'Refine',
  companyName: '',          // 상호 (사업자등록증의 상호)
  representative: '',       // 대표자 성명 (= 개인정보 보호책임자)
  registrationNumber: '',   // 사업자등록번호 (000-00-00000)
  address: '',              // 사업장 소재지
  email: '',                // 고객문의·개인정보 문의 이메일
  mailOrderNumber: '',      // 통신판매업 신고번호 (유료 판매를 할 때만)
};

// 약관·방침 시행일. 내용을 바꾸면 날짜를 갱신하고 이전 버전은 git 이력으로 보관
export const POLICY_EFFECTIVE_DATE = '2026-12-14';

export function isBusinessInfoComplete(): boolean {
  const { companyName, representative, registrationNumber, email } = BUSINESS_INFO;
  return Boolean(companyName && representative && registrationNumber && email);
}
