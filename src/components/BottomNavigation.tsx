import { NavLink } from 'react-router-dom';
import { TreePine, Circle, Info, BookOpen } from 'lucide-react';

const items = [
  { to: '/', label: 'Ёлка', icon: TreePine },
  { to: '/my-wish', label: 'Мой шар', icon: Circle },
  { to: '/about', label: 'О проекте', icon: Info },
  { to: '/rules', label: 'Правила', icon: BookOpen },
];

export default function BottomNavigation() {
  return (
    <nav className="bottom-nav" role="navigation" aria-label="Основная навигация">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `bottom-nav__item ${isActive ? 'active' : ''}`}
        >
          <Icon size={22} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
