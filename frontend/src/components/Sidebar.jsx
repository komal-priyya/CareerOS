import React from 'react'
import { Link } from 'react-router-dom'

const Sidebar = () => {
  return (
    <div className=''>
                <Link to='/dashboard'>Dashboard</Link>
 <Link to ='/today'>Today</Link>
  <Link to='/tasks'>Tasks</Link>
  <Link to='/goals'>Goals</Link>
  <Link to='/projects'>Projects</Link>
  <Link to='/opportunities'>Opportunitues</Link>
  <Link to='/applications'>Applications</Link>
  <Link to='/interviews'>Interviews</Link>
  <Link to='/knowledge_hub'>Knowledge Hub</Link>
    <Link to='/Ai_Mentor'>Ai Mentor</Link>


      
       
    </div>
  )
}

export default Sidebar
