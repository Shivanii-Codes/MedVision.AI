import { useState } from 'react';
import type { ElementType } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from 'next-themes';
import { useAuth } from '@/contexts/AuthContext';
import { useAlerts } from '@/contexts/AlertsContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Menu, Home, History, BarChart3, Bell, Settings,
  Images, FileText, CalendarDays, Pill, Activity,
  DatabaseBackup, Network, GitCompare, Sun, Moon,
  UserCircle, ShieldAlert, Layers3, Wand2,
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: ElementType;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Analysis',
    items: [
      { name: 'Home',          href: '/',          icon: Home },
      { name: 'History',       href: '/history',   icon: History },
      { name: 'Compare',       href: '/compare',   icon: GitCompare },
      { name: 'Statistics',    href: '/stats',     icon: BarChart3 },
      { name: 'Image Gallery', href: '/gallery',   icon: Images },
      { name: 'Reports',       href: '/reports',   icon: FileText },
    ],
  },
  {
    label: 'AI Tools',
    items: [
      { name: '3D Viewer',       href: '/viewer',          icon: Layers3 },
      { name: 'Lesion Tracking', href: '/lesion-tracking', icon: Activity },
      { name: 'Segmentation',    href: '/segmentation',    icon: Wand2 },
    ],
  },
  {
    label: 'Health',
    items: [
      { name: 'Appointments', href: '/appointments', icon: CalendarDays },
      { name: 'Medications',  href: '/medications',  icon: Pill },
      { name: 'Symptoms',     href: '/symptoms',     icon: Activity },
      { name: 'Vitals',       href: '/vitals',       icon: Activity },
    ],
  },
  {
    label: 'Alerts',
    items: [
      { name: 'Alerts',         href: '/alerts',         icon: Bell },
      { name: 'Critical Alerts',href: '/critical-alerts',icon: ShieldAlert },
      { name: 'Alert Settings', href: '/alert-settings', icon: Settings },
    ],
  },
  {
    label: 'Account',
    items: [
      { name: 'Patient Profile', href: '/patient-profile', icon: UserCircle },
      { name: 'Data Backup',     href: '/backup',          icon: DatabaseBackup },
      { name: 'EMR Integration', href: '/emr',             icon: Network },
    ],
  },
];

const DESKTOP_NAV: NavItem[] = [
  { name: 'Home',         href: '/',             icon: Home },
  { name: 'History',      href: '/history',      icon: History },
  { name: 'Statistics',   href: '/stats',        icon: BarChart3 },
  { name: 'Gallery',      href: '/gallery',      icon: Images },
  { name: 'Appointments', href: '/appointments', icon: CalendarDays },
];

export function Header() {
  const { user, profile, signOut } = useAuth();
  const { triggeredCount } = useAlerts();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? location.pathname === '/' : location.pathname.startsWith(href);

  const linkClass = (href: string) =>
    `text-sm transition-colors ${
      isActive(href)
        ? 'text-foreground font-medium'
        : 'text-muted-foreground hover:text-foreground font-normal'
    }`;

  const mobileLinkClass = (href: string) =>
    `flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
      isActive(href)
        ? 'bg-accent text-foreground font-medium'
        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur-sm supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">

        {/* Logo + desktop nav */}
        <div className="flex items-center gap-7 min-w-0">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            {/* Minimal cross mark */}
            <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
              <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7" stroke="hsl(var(--border))" strokeWidth="1.5" />
              <rect x="14.5" y="9" width="3" height="14" rx="1" fill="hsl(var(--primary))" />
              <rect x="9"    y="14.5" width="14" height="3" rx="1" fill="hsl(var(--primary))" />
            </svg>
            <span className="hidden sm:block text-sm font-semibold text-foreground tracking-tight">MedScan AI</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-5">
            {DESKTOP_NAV.map((item) => (
              <Link key={item.name} to={item.href} className={linkClass(item.href)}>
                {item.name}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1 shrink-0">
          {user ? (
            <>
              {/* Theme toggle */}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>

              {/* Alert bell */}
              <Link to="/alerts" aria-label={`${triggeredCount} active alerts`}>
                <Button variant="ghost" size="icon" className="relative h-8 w-8 text-muted-foreground hover:text-foreground">
                  <Bell className="h-4 w-4" />
                  {triggeredCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
                      {triggeredCount > 9 ? '9+' : triggeredCount}
                    </span>
                  )}
                </Button>
              </Link>

              {/* Avatar dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 rounded-full p-0 ml-1">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
                        {profile?.email?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <p className="text-sm font-medium">{profile?.email?.split('@')[0] || 'User'}</p>
                    <p className="text-xs text-muted-foreground capitalize mt-0.5">{profile?.role || 'user'}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/patient-profile">Patient Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/critical-alerts">Critical Alerts</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/vitals">Vitals Tracking</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/viewer">3D Viewer</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/lesion-tracking">Lesion Tracking</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/segmentation">Segmentation</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/reports">Reports</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/compare">Compare Scans</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/backup">Data Backup</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/emr">EMR Integration</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut()} className="text-destructive focus:text-destructive">Sign out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Mobile hamburger */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden h-8 w-8 text-muted-foreground hover:text-foreground">
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 bg-background overflow-y-auto p-0">
                  {/* Mobile nav header */}
                  <div className="flex items-center gap-2.5 px-5 py-5 border-b border-border">
                    <svg viewBox="0 0 32 32" width="24" height="24" fill="none">
                      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7" stroke="hsl(var(--border))" strokeWidth="1.5" />
                      <rect x="14.5" y="9" width="3" height="14" rx="1" fill="hsl(var(--primary))" />
                      <rect x="9" y="14.5" width="14" height="3" rx="1" fill="hsl(var(--primary))" />
                    </svg>
                    <span className="text-sm font-semibold text-foreground">MedScan AI</span>
                  </div>

                  <nav className="px-3 py-4 space-y-5">
                    {NAV_GROUPS.map((group) => (
                      <div key={group.label}>
                        <p className="px-3 mb-1.5 section-label">{group.label}</p>
                        <div className="space-y-0.5">
                          {group.items.map((item) => (
                            <Link
                              key={item.name}
                              to={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={mobileLinkClass(item.href)}
                            >
                              <item.icon className="h-4 w-4 shrink-0" />
                              <span className="flex-1">{item.name}</span>
                              {item.href === '/alerts' && triggeredCount > 0 && (
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
                                  {triggeredCount > 9 ? '9+' : triggeredCount}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </nav>
                </SheetContent>
              </Sheet>
            </>
          ) : (
            <Button asChild size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
