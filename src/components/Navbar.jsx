import { NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Navbar() {
  async function handleLogout() {
    await supabase.auth.signOut()
  }

  return (
    <nav className="navbar">
      <div className="nav-brand">SS Dump</div>
      <div className="nav-links">
        <NavLink to="/" end>Gallery</NavLink>
        <NavLink to="/search">Search</NavLink>
        <NavLink to="/tags">Tags</NavLink>
        <NavLink to="/upload">Upload</NavLink>
        <button onClick={handleLogout} className="nav-logout">Logout</button>
      </div>
    </nav>
  )
}
