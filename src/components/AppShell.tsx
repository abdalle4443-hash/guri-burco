import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { DesktopHeader, MobileTopBar } from './SiteHeader';
import { InstallPrompt } from './InstallPrompt';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorBanner } from './ErrorBanner';
import { cn } from '../utils/cn';

export function AppShell() {
  const { pathname } = useLocation();
  const isMap = pathname === '/';
  const isDetail = pathname.startsWith('/hanti/');
  const isAgent = pathname.startsWith('/maamul');
  const showNav = !isDetail;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface">
      <DesktopHeader />
      {!isMap && !isAgent ? <MobileTopBar /> : null}
      <main
        className={cn(
          'min-h-0 flex-1 overflow-y-auto overscroll-contain',
          showNav && !isMap && 'pb-28 md:pb-0',
          isMap && 'overflow-hidden',
          isDetail && 'pb-36 md:pb-0',
        )}
      >
        {/* key resets the boundary when navigating away from a crashed page */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
        {!isMap ? <div className="hidden h-6 md:block" aria-hidden /> : null}
      </main>
      {showNav ? <BottomNav /> : null}
      {/* Not on the map: it would cover the empty-state / listing card. */}
      {!isMap ? <InstallPrompt /> : null}
      <ErrorBanner />
    </div>
  );
}
