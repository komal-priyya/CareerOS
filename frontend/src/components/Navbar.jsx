import Avatar from './Avatar';
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useLogout from '../hooks/useLogout'
const Navbar = () => {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    const load = () => fetch("http://localhost:5000/api/auth/profile", { credentials: "include" }).then(r => r.ok ? r.json() : null).then(data => setProfile(data?.data || null)).catch(() => {});
    load();
    window.addEventListener("profile-updated", load);
    return () => window.removeEventListener("profile-updated", load);
  }, []);
  const [isopen, setIsopen]= useState(false)
const [theme, setTheme] = useState(() => localStorage.getItem('careeros:theme') || 'light');
const [accent, setAccent] = useState(() => localStorage.getItem('careeros:accent') || 'blue');
const [appearanceOpen, setAppearanceOpen] = useState(false);
const [brightness, setBrightness] = useState(() => Number(localStorage.getItem('careeros:brightness')) || 100);
const [brightnessOpen, setBrightnessOpen] = useState(false);
const{handleLogout,loading,error}= useLogout()
useEffect(() => {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.accent = accent;
  document.documentElement.style.setProperty('--app-brightness', `${brightness}%`);
  localStorage.setItem('careeros:theme', theme);
  localStorage.setItem('careeros:accent', accent);
  localStorage.setItem('careeros:brightness', String(brightness));
}, [theme, accent, brightness]);
const handleProfileClick = ()=>{
  setIsopen(prev=>!prev);
}


const handleDropdown=()=>{
  setIsopen(false)
}
  return (
    <header className="career-topbar">
      <div className="career-top-search" aria-hidden="true">⌕ <span>Search tasks, notes, opportunities...</span></div>
      <div className="career-top-actions">
       <time>{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</time>
       <div className="brightness-control-wrap"><button type="button" className="theme-toggle brightness-button" aria-expanded={brightnessOpen} onClick={() => setBrightnessOpen((open) => !open)} title="Adjust app brightness">☼ Brightness</button>{brightnessOpen && <div className="brightness-popover"><label className="brightness-control"><span>App brightness <b>{brightness}%</b></span><input aria-label="App brightness" type="range" min="60" max="120" step="5" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} /><small><span>Dim</span><span>Bright</span></small></label></div>}</div>
       <div className="appearance-control"><button type="button" className="theme-toggle" aria-expanded={appearanceOpen} onClick={() => setAppearanceOpen((open) => !open)} title="Choose appearance">◐ Theme</button>{appearanceOpen && <div className="appearance-menu" role="dialog" aria-label="Appearance settings"><strong>Appearance</strong><div className="appearance-modes"><button type="button" className={theme === 'light' ? 'selected' : ''} onClick={() => setTheme('light')}>☀ Light</button><button type="button" className={theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')}>☾ Dark</button><button type="button" className={theme === 'colorful' ? 'selected' : ''} onClick={() => setTheme('colorful')}>✦ Colorful</button></div><span className="appearance-label">Choose a color</span><div className="appearance-colors" role="group" aria-label="Colorful theme colors">{[['blue','#4b72e8','Blue'],['purple','#8655d8','Purple'],['teal','#159a91','Teal'],['rose','#dd567d','Rose'],['amber','#df8b25','Amber']].map(([name, value, label]) => <button type="button" key={name} className={accent === name ? 'selected' : ''} aria-label={`${label} color`} aria-pressed={accent === name} title={label} style={{ '--swatch': value }} onClick={() => { setAccent(name); setTheme('colorful'); }} />)}</div></div>}</div>
       <div className="career-profile">
       <button type="button" className="career-profile-button" aria-expanded={isopen} onClick={handleProfileClick}><Avatar src={profile?.profilePicture} name={profile?.name || "Account"} className="career-avatar" /> Account ⌄</button>
     { isopen && (
      <div className="career-profile-menu">
      <Link to = "/profile" onClick={handleDropdown} >Profile</Link>
      
        <button onClick={handleLogout} disabled={loading}>
          { loading ? "logging out" : "logout"}
        </button>
        {error && <p role="alert">{error}</p>}
      
</div>
     )
    }
        </div>
      </div>
     </header>
    // </div>
  )
}

export default Navbar
