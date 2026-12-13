import type { GetStaticProps } from 'next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import nextI18NextConfig from '@/next-i18next.config.js';
import Link from 'next/link';
import LegalDocument, { type LegalSection } from '@/components/common/LegalDocument';
import { BUSINESS_INFO } from '@/lib/business-info';
import { MAX_LINKS_PER_USER } from '@/lib/constants';

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: await serverSideTranslations(locale ?? nextI18NextConfig.i18n.defaultLocale, ['common'], nextI18NextConfig),
});

export default function TermsPage() {
  const b = BUSINESS_INFO;
  const owner = b.companyName || b.serviceName;

  const sections: LegalSection[] = [
    {
      title: '목적',
      body: <p>이 약관은 {owner}(이하 &ldquo;회사&rdquo;)가 제공하는 {b.serviceName} 서비스(이하 &ldquo;서비스&rdquo;)의 이용 조건과 절차, 회사와 이용자의 권리·의무를 정하는 것을 목적으로 합니다.</p>,
    },
    {
      title: '약관의 효력과 변경',
      body: <p>이 약관은 서비스 화면에 게시하여 효력이 생깁니다. 회사는 관련 법령을 위반하지 않는 범위에서 약관을 변경할 수 있으며, 변경 시 시행 7일 전(이용자에게 불리한 변경은 30일 전)부터 서비스 화면에 알립니다. 변경에 동의하지 않는 이용자는 탈퇴할 수 있습니다.</p>,
    },
    {
      title: '회원 가입',
      body: <p>이용자는 토스 로그인 또는 Google 로그인으로 가입하며, 가입 시 이 약관과 <Link href="/legal/privacy" className="underline">개인정보처리방침</Link>에 동의한 것으로 봅니다. 서비스는 만 14세 이상만 이용할 수 있습니다.</p>,
    },
    {
      title: '서비스의 내용',
      body: (
        <ul>
          <li>링크 저장, 분류, 검색, 내보내기 등 링크 관리 기능을 무료로 제공합니다.</li>
          <li>회원 1인당 저장할 수 있는 링크는 최대 {MAX_LINKS_PER_USER}개이며, 회사는 이 한도를 변경할 수 있습니다.</li>
          <li>회사는 운영상·기술상 필요에 따라 서비스의 일부를 변경하거나 중단할 수 있으며, 중요한 변경은 사전에 알립니다.</li>
        </ul>
      ),
    },
    {
      title: '이용자의 의무',
      body: (
        <ul>
          <li>타인의 정보를 도용하거나 서비스를 부정한 목적으로 이용해서는 안 됩니다.</li>
          <li>법령에 위반되는 콘텐츠를 저장·공유하거나 서비스 운영을 방해해서는 안 됩니다.</li>
          <li>이를 위반하면 회사는 서비스 이용을 제한할 수 있습니다.</li>
        </ul>
      ),
    },
    {
      title: '회원 탈퇴',
      body: <p>이용자는 언제든지 설정 &gt; 회원탈퇴에서 탈퇴할 수 있으며, 탈퇴하면 저장한 정보는 개인정보처리방침에 따라 즉시 삭제되어 복구할 수 없습니다. 토스 앱에서 로그인 연결을 끊은 경우에도 탈퇴로 처리됩니다.</p>,
    },
    {
      title: '저장된 콘텐츠와 책임의 제한',
      body: (
        <ul>
          <li>이용자가 저장한 링크와 그 내용에 대한 권리와 책임은 이용자에게 있습니다.</li>
          <li>링크가 가리키는 외부 사이트의 내용은 회사가 제공하거나 보증하지 않습니다.</li>
          <li>회사는 천재지변, 외부 서비스 장애 등 회사의 고의 또는 과실 없이 발생한 손해에 대해서는 책임을 지지 않습니다.</li>
          <li>무료 서비스 특성상 데이터 손실에 대비해 중요한 정보는 내보내기 기능으로 별도 보관하기를 권장합니다.</li>
        </ul>
      ),
    },
    {
      title: '분쟁 해결',
      body: <p>서비스 이용과 관련한 분쟁은 대한민국 법을 따르며, 소송이 제기되는 경우 「민사소송법」에 따른 관할 법원으로 합니다. 문의는 {b.email || '(이메일)'}로 해 주세요.</p>,
    },
  ];

  return (
    <LegalDocument
      title="이용약관"
      intro={<p>{b.serviceName} 서비스를 이용해 주셔서 감사합니다. 서비스를 이용하기 전에 아래 약관을 확인해 주세요.</p>}
      sections={sections}
    />
  );
}
