import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const apiDir = path.join(root, 'pages', 'api');
const tmpApiDir = path.join(root, '.toss-tmp-api');
const linkDetailPath = path.join(root, 'pages', 'link', '[id].tsx');
const linkDetailBackup = path.join(root, '.toss-tmp-link-id.tsx');

function restore() {
  if (fs.existsSync(tmpApiDir) && !fs.existsSync(apiDir)) {
    fs.renameSync(tmpApiDir, apiDir);
  }
  if (fs.existsSync(linkDetailBackup)) {
    fs.copyFileSync(linkDetailBackup, linkDetailPath);
    fs.unlinkSync(linkDetailBackup);
  }
}

process.on('SIGINT', () => { restore(); process.exit(1); });
process.on('SIGTERM', () => { restore(); process.exit(1); });

try {
  // 1. output: 'export'에서는 pages/api를 제외해야 함
  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, tmpApiDir);
  }

  // 2. pages/link/[id].tsx의 getServerSideProps를 정적 export용으로 임시 대체
  if (fs.existsSync(linkDetailPath)) {
    fs.copyFileSync(linkDetailPath, linkDetailBackup);
    const original = fs.readFileSync(linkDetailPath, 'utf8');
    const replaced = original
      .replace(/export const getServerSideProps[\s\S]*?\n\};\n/, '')
      .replace(/import \{ createSupabaseServerClient \} from '@\/lib\/supabase';\n/, '');
    const withStatic = `${replaced}\nexport const getStaticPaths = async () => ({ paths: ['999', '998', '997', '996'].map((id) => ({ params: { id } })), fallback: false });\nexport const getStaticProps = async () => ({ props: { ...(await serverSideTranslations('ko', ['common'], nextI18NextConfig)) } });\n`;
    fs.writeFileSync(linkDetailPath, withStatic, 'utf8');
  }

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://refine-rust.vercel.app';
  console.log(`[toss-build] Building static bundle (API: ${apiBase})...`);

  execSync('npx next build --webpack', {
    stdio: 'inherit',
    env: {
      ...process.env,
      BUILD_TARGET: 'toss',
      NEXT_PUBLIC_IS_TOSS_APP: 'true',
      NEXT_PUBLIC_API_BASE_URL: apiBase,
    },
  });

  console.log('[toss-build] Packaging .ait artifact...');
  execSync('npx ait build', { stdio: 'inherit' });
} finally {
  restore();
}
