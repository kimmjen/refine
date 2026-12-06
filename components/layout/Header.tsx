import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { LogOut, Moon, Sun, Settings, Library, LayoutGrid, Languages } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import RefineLogo from '@/components/common/RefineLogo';
import { useTranslation } from 'next-i18next';
import { apiUrl } from '@/lib/api-url';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function Header() {
  const router = useRouter();
  const { user, session, isLoading, signOut } = useAuth();
  const { t } = useTranslation('common');
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development' || !session?.access_token) {
      setIsAdmin(false);
      return;
    }
    let cancelled = false;
    fetch(apiUrl('/api/admin/check'), {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((res) => (res.ok ? res.json() : { isAdmin: false }))
      .then((data) => {
        if (!cancelled) setIsAdmin(Boolean(data.isAdmin));
      })
      .catch(() => {
        if (!cancelled) setIsAdmin(false);
      });
    return () => { cancelled = true; };
  }, [session?.access_token]);

  const handleLogout = async () => { await signOut(); };

  const switchLocale = () => {
    const nextLocale = router.locale === 'ko' ? 'en' : 'ko';
    router.push(router.pathname, router.asPath, { locale: nextLocale });
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'U';
  const avatarUrl = user?.user_metadata?.avatar_url;

  const canViewUiKit = process.env.NODE_ENV === 'development' || isAdmin;

  const navItems = [
    { href: '/', label: t('library'), icon: Library },
    ...(canViewUiKit ? [{ href: '/components', label: t('ui_kit'), icon: LayoutGrid }] : []),
  ];

  return (
    <div className="sticky top-0 z-50 w-full p-3">
      <Card className="max-w-6xl mx-auto flex h-12 items-center justify-between px-3 rounded-xl border border-border bg-card/90 backdrop-blur-xl shadow-xs">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <RefineLogo size={20} />
        </Link>

        {/* Center Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-muted/50 rounded-lg p-1">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-medium transition-colors",
                router.pathname === item.href
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <item.icon size={12} />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Side */}
        <div className="flex items-center gap-1.5">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg overflow-hidden p-0">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-[10px] font-bold text-primary-foreground">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 rounded-xl p-1 mt-1">
                {/* Theme Toggle */}
                {mounted && (
                  <DropdownMenuItem onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} className="rounded-lg text-xs">
                    {resolvedTheme === 'dark' ? <Sun size={12} className="mr-2" /> : <Moon size={12} className="mr-2" />}
                    {resolvedTheme === 'dark' ? t('light_mode') : t('dark_mode')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={switchLocale} className="rounded-lg text-xs">
                  <Languages size={12} className="mr-2" />
                  {router.locale === 'ko' ? 'English' : '한국어'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="rounded-lg text-xs">
                  <Link href="/profile"><Settings size={12} className="mr-2" />{t('settings')}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="rounded-lg text-xs text-destructive focus:text-destructive">
                  <LogOut size={12} className="mr-2" />{t('sign_out')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : !isLoading && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={switchLocale}
                className="h-8 px-2.5 rounded-lg text-xs text-muted-foreground hover:text-foreground gap-1"
                aria-label="Switch language"
              >
                <Languages size={14} />
                <span>{router.locale === 'ko' ? 'EN' : '한국어'}</span>
              </Button>
              <Button asChild size="sm" className="h-8 px-3 rounded-lg text-xs">
                <Link href="/auth/login">{t('sign_in')}</Link>
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
