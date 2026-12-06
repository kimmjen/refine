import { useEffect, useState } from 'react';
import Head from 'next/head';
import Header from './Header';
import SEO from '../common/SEO';
import { isTossApp } from '@/lib/toss';

interface LayoutShellProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  image?: string;
}

export default function LayoutShell({ 
  children, 
  title,
  description,
  image,
}: LayoutShellProps) {
  const [inTossApp, setInTossApp] = useState(() => process.env.NEXT_PUBLIC_IS_TOSS_APP === 'true');

  useEffect(() => {
    if (!inTossApp && isTossApp()) setInTossApp(true);
  }, [inTossApp]);

  return (
    <>
      <SEO 
        title={title}
        description={description}
        image={image}
      />
      
      <Head>
        {/* Viewport - 접근성을 위해 확대 허용 */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen flex flex-col">
        {!inTossApp && <Header />}
        <main className="flex-1 w-full pb-12">
          {children}
        </main>
      </div>
    </>
  );
}
