import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import NavigationButtons from '../components/NavigationButtons';

const links = [
  ['Dashboard', '/dashboard', '⌂'], ['Calendar', '/calendar', '▦'], ['Today', '/today', '▣'], ['Tasks', '/tasks', '☑'],
  ['Goals', '/goals', '◎'], ['Projects', '/projects', '▱'],
  ['Opportunities', '/opportunities', '▢'], ['Applications', '/applications', '▤'],
  ['Journal', '/journal', '✎'],
  ['Interviews', '/interviews', '◉'], ['Developer Growth', '/developer-growth', '▥'],
  ['Knowledge Hub', '/knowledge_hub', '▧'], ['AI Mentor', '/Ai_Mentor', '✧'],
];

export default function MainLayout() {
  return <div className="career-shell">
    <aside className="career-sidebar">
      <div className="career-brand"><span className="career-mark">◢</span><strong>CareerOS</strong></div>
      <p className="career-tagline">Build today for a brighter tomorrow</p>
      <nav aria-label="Main navigation" className="career-nav">
        {links.map(([label, path, icon]) => <NavLink key={path} to={path} className={({ isActive }) => `career-nav-link${isActive ? ' active' : ''}`}><span aria-hidden="true">{icon}</span>{label}</NavLink>)}
      </nav>
    </aside>
    <div className="career-main"><Navbar /><div className="career-content"><NavigationButtons /><Outlet /></div></div>
  </div>;
}
