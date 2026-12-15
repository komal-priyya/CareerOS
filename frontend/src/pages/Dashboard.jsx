import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const base = 'http://localhost:5000/api';
const dateLabel = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const isToday = (value) => {
  if (!value) return false;
  const date = new Date(value);
  const today = new Date();
  return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
};

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [practiceCount, setPracticeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const read = async (label, path) => {
      const response = await fetch(`${base}${path}`, { credentials: 'include' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(`${label}: ${data.message || `Request failed (${response.status})`}`);
      return data;
    };
    Promise.allSettled([read('Profile', '/auth/profile'), read('Tasks', '/tasks/getAllTasks'), read('Opportunities', '/opportunities'), read('Practice sessions', '/interview-practice/sessions')]).then((results) => {
      if (!active) return;
      if (results[0].status === 'fulfilled') setUser(results[0].value.data);
      if (results[1].status === 'fulfilled') setTasks(results[1].value.data || []);
      if (results[2].status === 'fulfilled') setOpportunities(results[2].value.opportunities || []);
      if (results[3].status === 'fulfilled') setPracticeCount(results[3].value.total || 0);
      const failures = results.filter((result) => result.status === 'rejected').map((result) => result.reason?.message || 'Unknown request error');
      if (failures.length) setError(`Some dashboard data could not be loaded — ${failures.join('; ')}`);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const toggleTask = async (task) => {
    const status = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const response = await fetch(`${base}/tasks/${task._id}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not update task');
      setTasks((previous) => previous.map((item) => item._id === task._id ? data.data : item));
      setError('');
    } catch (err) { setError(err.message); }
  };

  const todaysTasks = tasks.filter((task) => isToday(task.dueDate));
  const completed = tasks.filter((task) => task.status === 'completed').length;
  const pending = tasks.filter((task) => task.status !== 'completed' && task.status !== 'cancelled').length;
  const deadlines = [
    ...tasks.filter((task) => task.dueDate && task.status !== 'completed' && task.status !== 'cancelled').map((task) => ({ id: `task-${task._id}`, title: task.title, date: task.dueDate, type: 'Task' })),
    ...opportunities.filter((item) => item.deadline).map((item) => ({ id: `opportunity-${item._id}`, title: item.title, date: item.deadline, type: 'Opportunity' })),
  ].filter((item) => new Date(item.date) >= new Date()).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 5);

  return <div className="dashboard-page">
    <div className="career-page-heading"><div><h1>{user?.name ? `Good to see you, ${user.name}` : 'Dashboard'}</h1><p>Here’s your progress. Keep showing up!</p></div><span className="career-motto">Consistent steps<br />create extraordinary results.</span></div>
    {loading && <p role="status">Loading dashboard...</p>}
    {error && <p role="alert" className="dashboard-error">{error}</p>}
    <div className="dashboard-metrics">
      <div className="dashboard-metric"><span className="metric-icon green">✓</span><div><small>Tasks completed</small><strong>{completed}</strong></div></div>
      <div className="dashboard-metric"><span className="metric-icon blue">☷</span><div><small>Tasks remaining</small><strong>{pending}</strong></div></div>
      <div className="dashboard-metric"><span className="metric-icon purple">▢</span><div><small>Opportunities</small><strong>{opportunities.length}</strong></div></div>
      <div className="dashboard-metric"><span className="metric-icon orange">◉</span><div><small>Practice sessions</small><strong>{practiceCount}</strong></div></div>
    </div>
    <div className="dashboard-panels">
      <section className="dashboard-panel"><div className="dashboard-panel-head"><h2>Today’s Tasks</h2><Link to="/today">View all →</Link></div>{todaysTasks.length ? <ul className="dashboard-task-list">{todaysTasks.slice(0, 6).map((task) => <li key={task._id}><input aria-label={`Mark ${task.title} complete`} type="checkbox" checked={task.status === 'completed'} onChange={() => toggleTask(task)} /><span className={task.status === 'completed' ? 'done' : ''}>{task.title}</span><small>{task.priority}</small></li>)}</ul> : <p className="dashboard-empty">No tasks scheduled for today.</p>}</section>
      <section className="dashboard-panel"><div className="dashboard-panel-head"><h2>Upcoming Deadlines</h2><Link to="/tasks">View tasks →</Link></div>{deadlines.length ? <ul className="dashboard-deadlines">{deadlines.map((item) => <li key={item.id}><span className="deadline-date">{dateLabel(item.date)}</span><span><strong>{item.title}</strong><small>{item.type}</small></span></li>)}</ul> : <p className="dashboard-empty">No upcoming deadlines.</p>}</section>
      <section className="dashboard-panel"><div className="dashboard-panel-head"><h2>Quick Snapshot</h2></div><Link className="snapshot-row" to="/tasks"><span>☑ Tasks</span><strong>{tasks.length}</strong></Link><Link className="snapshot-row" to="/opportunities"><span>▢ Opportunities</span><strong>{opportunities.length}</strong></Link><Link className="snapshot-row" to="/interviews"><span>◉ Practice sessions</span><strong>{practiceCount}</strong></Link></section>
    </div>
  </div>;
}
