import { Link } from 'react-router-dom';

export default function AuthLayout({ title, children }) {
  return <main className="auth-page">
    <section className="auth-shell auth-panel" aria-labelledby="auth-title">
      <div className="auth-form-wrap">
        <Link className="auth-brand" to="/">CareerOS</Link>
        <h1 id="auth-title">{title}</h1>
        {children}
      </div>
    </section>
  </main>;
}
