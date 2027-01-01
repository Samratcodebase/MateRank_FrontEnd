import './AdminLogin.css'

export function AdminLogin({ email, password, toast, setEmail, setPassword, login }) {
  return (
    <main className="admin-login-page">
      <form className="admin-login-card" onSubmit={login}>
        <div className="brand-mark">M</div><span className="kicker">MateRank administration</span><h1>Admin sign in</h1>
        <label><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="submit-button" type="submit">Sign in</button>
        <a href="/">Back to ranking</a>
      </form>
      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </main>
  )
}
