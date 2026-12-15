import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useLogout from '../hooks/useLogout';
import Avatar from '../components/Avatar';

export default function ProfileMenu() {
  const { handleLogout, loading, error } = useLogout();
  const [user, setUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  useEffect(() => {
    fetch('http://localhost:5000/api/auth/profile', { credentials: 'include' })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Failed to load profile'); return data.data; })
      .then(setUser).catch(err => setProfileError(err.message)).finally(() => setProfileLoading(false));
  }, []);
  return <div className="profile-page">
    <div className="career-page-heading"><div><h1>My profile</h1><p>Your personal space in CareerOS.</p></div></div>
    <section className="profile-card">
      {profileLoading ? <p role="status">Loading profile…</p> : user && <>
        <Avatar src={user.profilePicture} name={user.name} />
        <h2>{user.name}</h2><p className="profile-email">{user.email}</p>
        <div className="profile-details"><span>Full name<strong>{user.name}</strong></span><span>Email address<strong>{user.email}</strong></span></div>
        <div className="profile-actions"><Link className="account-primary" to="/profile/edit">Edit profile</Link><button className="account-secondary" onClick={handleLogout} disabled={loading}>{loading ? 'Logging out…' : 'Log out'}</button></div>
      </>}
      {(error || profileError) && <p className="account-error" role="alert">{error || profileError}</p>}
    </section>
  </div>;
}
