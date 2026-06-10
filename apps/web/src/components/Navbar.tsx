import { observer } from 'mobx-react-lite';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Palette, Package2 } from 'lucide-react';
import { Button } from './ui/button';
import { useUiStore } from '@stores/rootStore';
import { cn } from '@lib/cn';

const THEME_ICONS = {
  light: <Moon className="h-4 w-4" />,
  dark: <Palette className="h-4 w-4" />,
  custom: <Sun className="h-4 w-4" />,
};

const THEME_LABELS = {
  light: 'Тёмная тема',
  dark: 'Кастомная тема',
  custom: 'Светлая тема',
};

export const Navbar = observer(() => {
  const ui = useUiStore();
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <Package2 className="h-6 w-6 text-primary" />
          <span className="hidden sm:inline">Product Catalog</span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1 ml-4">
          {[
            { to: '/', label: 'Главная' },
            { to: '/products', label: 'Товары' },
            { to: '/facilities', label: 'Объекты' },
          ].map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                'px-3 py-1.5 rounded-md text-sm transition-colors hover:bg-accent hover:text-accent-foreground',
                pathname === to
                  ? 'bg-accent text-accent-foreground font-medium'
                  : 'text-muted-foreground',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => ui.toggleTheme()}
          title={THEME_LABELS[ui.theme]}
        >
          {THEME_ICONS[ui.theme]}
          <span className="sr-only">{THEME_LABELS[ui.theme]}</span>
        </Button>
      </div>
    </header>
  );
});
