import Calendar from './pages/Calendar';
import Applications from './pages/Applications'
import Dashboard from './pages/Dashboard'
import Opportunities from './pages/Opportunities'
import CreateOpportunity from './pages/CreateOpportunity'
// import AddTask from './pages/Task'
import Today from './pages/Today'
import {Routes,Route} from 'react-router-dom'
import Register from './pages/Register'
import Login from './pages/Login'
import GuestRoute from './components/GuestRoute'
import ProtectedRoute from './components/ProtectedRoute'
import ProfileMenu from './pages/ProfileMenu'
import EditProfile from './pages/EditProfile'
import MainLayout from './layouts/Layout'
import Tasks from './pages/Tasks'
import Interviews from './pages/Interviews'
import ReferenceEmptyPage from './pages/ReferenceEmptyPage'
import KnowledgeHub from './pages/KnowledgeHub'
import AiMentor from './pages/AiMentor'
import Journal from './pages/Journal'
import Goals from './pages/Goals'
import Projects from './pages/Projects'

const App = () => {
  return (

    <div>
      {/* <Navbar/> */}
      <div className="layout">
        {/* <Sidebar/> */}

        <main>
<Routes>

  <Route path ='/' element={
    <GuestRoute>
       <Login/>
    </GuestRoute>}
   />

  <Route path ='/register' element={
    <GuestRoute>
       <Register/>
    </GuestRoute>
   
    }/>
    <Route path ='/login' element={
      <GuestRoute>
        <Login/> 
      </GuestRoute>
     
      }/>
 
      <Route element={<MainLayout />}><Route path='/calendar' element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
      <Route path='/opportunities' element={<ProtectedRoute><Opportunities /></ProtectedRoute>} />
      <Route path='/opportunities/create' element={<ProtectedRoute><CreateOpportunity /></ProtectedRoute>} />
      <Route path='/applications' element={<ProtectedRoute><Applications /></ProtectedRoute>} />
      <Route path='/journal' element={<ProtectedRoute><Journal /></ProtectedRoute>} />
      <Route path='/goals' element={<ProtectedRoute><Goals /></ProtectedRoute>} />
      <Route path='/projects' element={<ProtectedRoute><Projects /></ProtectedRoute>} />
      <Route path='/developer-growth' element={<ProtectedRoute><ReferenceEmptyPage title="Developer Growth" /></ProtectedRoute>} />
      <Route path='/knowledge_hub' element={<ProtectedRoute><KnowledgeHub /></ProtectedRoute>} />
      <Route path='/Ai_Mentor' element={<ProtectedRoute><AiMentor /></ProtectedRoute>} />
      <Route path='/interviews' element={<ProtectedRoute><Interviews /></ProtectedRoute>} />

      <Route path='/dashboard' element={
      
      <ProtectedRoute>
        < Dashboard/>
      </ProtectedRoute>
     
    
    }/>
   <Route path='/profile' element={
    <ProtectedRoute>
    <ProfileMenu/>

    </ProtectedRoute>
   }
    />
    {/* <Route path='/tasks' element={<AddTask/>}/> */}
     <Route path='/today' element={
      <ProtectedRoute>
  <Today/>
      </ProtectedRoute>
     }/>
     
     <Route path='/tasks' element={
      <ProtectedRoute>
  <Tasks/>
      </ProtectedRoute>
     }/>
     <Route path='/profile/edit' element={
      <ProtectedRoute>
  <EditProfile/>
      </ProtectedRoute>
     }/>
     </Route>
</Routes>
        </main>
      </div>
   
</div>
  )
}
export default App

