import AuthLayout from '../components/AuthLayout';
import { useState } from 'react';
import { useEffect } from 'react';
import {Link, useNavigate} from 'react-router-dom'
 
const Register= () =>{
    const navigate = useNavigate();
const [FormData, setFormData] = useState(() => {
  const saved = localStorage.getItem("careerOS-register-draft");

  let draft;

  try {
    draft = saved ? JSON.parse(saved) : {};
  } catch {
    draft = {};
  }

  return {
    name: draft.name || "",
    email: draft.email || "",
    password: "",
    
  };
});

useEffect(() => {
  localStorage.setItem(
    "careerOS-register-draft",
    JSON.stringify({
      name: FormData.name,
      email: FormData.email
    })
  );
}, [FormData.name, FormData.email]);

const [error,setError]=useState('')
const [loading,setLoading]=useState(false);

const handleChange = (e)=>{

    setFormData({
    ...FormData  ,
    
    [e.target.name]:e.target.value,
    
    });
setError("");
};


const handleSubmit= async(e)=>{
e.preventDefault()
setError("")
try{
setLoading(true)
const response = await fetch("http://localhost:5000/api/auth/register",{
  method:"POST",

headers:{
"Content-Type":"application/json",

},
credentials:"include",
body:JSON.stringify({
    name:FormData.name.trim(),
     email: FormData.email.trim().toLowerCase(),
            password: FormData.password,

}),
})
const data = await response.json();

if(!response.ok){
    console.log(data.message)
setError(data.message || 'Account creation failed');
return;
}

localStorage.removeItem("careerOS-register-draft");
  navigate("/dashboard");
}catch(error){
console.error("Registration error :", error);
setError("Something went wrong Please try again");
}
finally {
      setLoading(false);
    }
};

return <AuthLayout title="Create account">
  <form className="account-form" onSubmit={handleSubmit}>
    <label htmlFor="name">Full name<input id="name" name="name" autoComplete="name" minLength={2} required value={FormData.name} onChange={handleChange} placeholder="Your name" /></label>
    <label htmlFor="email">Email address<input id="email" name="email" type="email" autoComplete="email" required value={FormData.email} onChange={handleChange} placeholder="you@example.com" /></label>
    <label htmlFor="password">Password<input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required value={FormData.password} onChange={handleChange} placeholder="Create a strong password" aria-describedby="password-rules" /></label>
    <small id="password-rules">Use at least 8 characters with uppercase and lowercase letters, a number, and a special character (!@#$%^&amp;*).</small>
    {error && <p className="account-error" role="alert">{error}</p>}
    <button className="account-primary" type="submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
  </form><p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
</AuthLayout>;
}
export default Register;
