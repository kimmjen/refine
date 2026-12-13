import Head from 'next/head';
import { useRouter } from 'next/router';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import LayoutShell from '@/components/layout/LayoutShell';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'next-i18next';
import { BUSINESS_INFO, POLICY_EFFECTIVE_DATE } from '@/lib/business-info';

export interface LegalSection {
  title: string;
  body: ReactNode;
}

/** 이용약관·개인정보처리방침 공통 레이아웃 (법적 문서라 한국어 원문만 제공) */
export default function LegalDocument({ title, intro, sections }: { title: string; intro: ReactNode; sections: LegalSection[] }) {
  const router = useRouter();
  const { t } = useTranslation('common');

  return (
    <>
      <Head>
        <title>{`${title} | ${BUSINESS_INFO.serviceName}`}</title>
      </Head>
      <LayoutShell>
        <article className="max-w-2xl mx-auto px-4 pt-2 pb-20 text-sm leading-relaxed text-foreground">
          <Button variant="ghost" size="sm" onClick={() => router.back()} className="-ml-2 mb-2 text-muted-foreground">
            <ArrowLeft size={16} />
            {t('back')}
          </Button>
          <h1 className="text-xl font-bold mb-1">{title}</h1>
          <p className="text-xs text-muted-foreground mb-6">시행일: {POLICY_EFFECTIVE_DATE}</p>
          <div className="mb-6 text-muted-foreground">{intro}</div>
          {sections.map((s, i) => (
            <section key={s.title} className="mb-6">
              <h2 className="font-semibold mb-2">{`제${i + 1}조 (${s.title})`}</h2>
              <div className="space-y-2 text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_table]:w-full [&_table]:text-xs [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:bg-muted [&_th]:text-left">
                {s.body}
              </div>
            </section>
          ))}
          <BusinessInfoFooter />
        </article>
      </LayoutShell>
    </>
  );
}

/** 사업자 정보 표시 — 비어 있는 항목은 숨김 */
export function BusinessInfoFooter({ className = '' }: { className?: string }) {
  const b = BUSINESS_INFO;
  const rows: [string, string][] = [
    ['상호', b.companyName],
    ['대표자', b.representative],
    ['사업자등록번호', b.registrationNumber],
    ['통신판매업 신고번호', b.mailOrderNumber],
    ['주소', b.address],
    ['문의', b.email],
  ];
  const filled = rows.filter(([, v]) => v);
  if (filled.length === 0) return null;
  return (
    <footer className={`border-t border-border pt-4 text-[11px] text-muted-foreground space-y-0.5 ${className}`}>
      {filled.map(([k, v]) => (
        <p key={k}>{k}: {v}</p>
      ))}
    </footer>
  );
}
