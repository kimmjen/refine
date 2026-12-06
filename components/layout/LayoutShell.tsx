import Head from 'next/head';
import Header from './Header';
import SEO from '../common/SEO';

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
        <Header />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 pb-12">
          {children}
        </main>
      </div>
    </>
  );
}
