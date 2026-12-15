import { useState } from 'react'
import AuthLayout from '../components/AuthLayout'
import { Link, useNavigate } from 'react-router-dom'

const Login =  () => {
    const navigate= useNavigate()

const [FormData, setFormData] = useState(() => ({
  email:"",
  password: ""
}));



    const [loading,setLoading]=useState()
    const [error,setError]=useState('')


const handleChange = (e)=>{
    setFormData({
        ...FormData,
        [e.target.name]:e.target.value

    })
}
    const handleSubmit = async(e)=>{
        e.preventDefault()
try{
    setError('')
    setLoading(true)
        const response = await fetch(`http://localhost:5000/api/auth/login`,{

            method:"POST",
headers:{
    "Content-Type":"application/json"
},

credentials:"include",
body:JSON.stringify({
    email:FormData.email.trim().toLowerCase(),
    password:FormData.password
})

        })
 const data =  await response.json()

 if(!response.ok){

    setError(data.message || "Login failed");
    return
 }


  navigate("/dashboard", { replace: true });

}
    catch(error){
console.error("Registration error: "+ error);
setError("Something went wrong Please try again")
    }finally{
setLoading(false)
    }
}



 
  return <AuthLayout title="Sign in">
    <form className="account-form" onSubmit={handleSubmit}>
      <label htmlFor="email">Email address<input id="email" type="email" name="email" autoComplete="email" required value={FormData.email} placeholder="you@example.com" onChange={handleChange} /></label>
      <label htmlFor="password">Password<input id="password" type="password" name="password" autoComplete="current-password" required value={FormData.password} placeholder="Enter your password" onChange={handleChange} /></label>
      {error && <p className="account-error" role="alert">{error}</p>}
      <button className="account-primary" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
    </form><p className="auth-switch">New to CareerOS? <Link to="/register">Create an account</Link></p>
  </AuthLayout>;
}
export default Login;
