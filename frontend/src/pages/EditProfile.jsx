

import { useEffect, useState } from 'react'

import Avatar from '../components/Avatar'

import { Link, useNavigate } from 'react-router-dom';



const EditProfile = () => {



  const [Loading, setLoading] = useState(true)

  const [profileError, setProfileError] = useState("");

  const [uploading, setUploading] = useState(false);



  const [saving, setSaving] = useState(false)

  const [user, setUser] = useState(null);

  const [previewUrl, setPreviewUrl] = useState(null)

  const navigate = useNavigate();

  const [formData, setformData] = useState({

    name: "",

    email: ""

  }

  )

  const [selectedPhoto, setselectedPhoto] = useState(null)



// select a photo

  const handlePhotoChange = (e) => {



    const file = e.target.files?.[0];

    if (!file) return;



    const allowedTypes = [

      "image/jpeg",

      "image/png",

      "image/webp"

    ];



    if (!allowedTypes.includes(file.type)) {

      setProfileError("Only JPG, PNG and WebP images are allowed")

      e.target.value = "";

      return;

    }

    if (file.size > 10 * 1024 * 1024) {

      setProfileError("Image must be 10 MB or smaller");

      e.target.value = "";

      return

    }

    setselectedPhoto(file)

    const url = URL.createObjectURL(file);

    setPreviewUrl(url);

    setProfileError("");



  }







  useEffect(() => {

    const loadProfile = async () => {

      try {

        setLoading(true)



        const response = await fetch(`http://localhost:5000/api/auth/profile`, {

          method: "GET",

          credentials: "include"

        })

        const data = await response.json()

        if (!response.ok) {



          throw new Error("Failed to load profile");

        }





        setformData({

          name: data.data.name,

          email: data.data.email,

        })



        setUser(data.data)



      } catch (error) {

        console.error(error)

        setProfileError("failed to load the profile")

      } finally {

        setLoading(false)



      }



    }

    loadProfile()

  }, [])



  // Release temporary preview URLS

  useEffect(() => {

    return () => {

      if (previewUrl) {

        URL.revokeObjectURL(previewUrl);

      }

    };

  }, [previewUrl]);



  // upload selected photo

  const handlePhotoUpload = async () => {

    if (!selectedPhoto) {

      setProfileError("Please select a photo first");

      return;

    }



    try {

      setUploading(true);

      setProfileError("");



      const photoData = new FormData();

      photoData.append("profilePhoto", selectedPhoto);



      const response = await fetch(

        "http://localhost:5000/api/auth/profile/photo",

        {

          method: "PATCH",

          credentials: "include",

          body: photoData

        }

      );



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.message || "Photo upload failed");

      }



      if (!data.data?.profilePicture) {
        throw new Error("The photo was not saved. Please restart the backend and try again.");
      }
      setUser((prev) => ({

        ...prev,

        ...data.data

      }));



      window.dispatchEvent(new Event("profile-updated"));

      setselectedPhoto(null);

      setPreviewUrl(null);



    } catch (err) {

      console.error(err);

      setProfileError(err.message);

    } finally {

      setUploading(false);

    }

  };











  const handleChange = (e) => {





    setformData((prev) => ({

      ...prev,

      [e.target.name]: e.target.value

    }))

  }

  // save updated name

  const handleUpdate = async (e) => {



    e.preventDefault()

    if (formData.name.trim().length < 2) {

      setProfileError("Name must contain at least 2 characters")

      return;

    }



    try {

      setProfileError("")

      setSaving(true)

      const response = await fetch(`http://localhost:5000/api/auth/profile`, {

        method: "PATCH",





        headers: {

          "Content-Type": "application/json",



        },

        credentials: "include",

        body: JSON.stringify({

          name: formData.name.trim(),





        }),

      })



      const data = await response.json()



      if (!response.ok) {



        throw new Error(data.message || "Failed to update profile")

      }



      window.dispatchEvent(new Event("profile-updated"));

      navigate("/profile")



    } catch (error) {

      console.error(error)

      setProfileError(error.message)

    } finally {

      setSaving(false)

    }





  }





  if (Loading) {

    return <p>Loading profile..</p>

  }

  return <div className="profile-page">

    <div className="career-page-heading"><div><h1>Edit profile</h1><p>Make yourself at home.</p></div><Link to="/profile">Back to profile</Link></div>

    <section className="profile-card profile-edit">

      <div className="profile-photo-editor">

        <Avatar src={previewUrl || user?.profilePicture} name={formData.name} />

        <label htmlFor="profilePhoto">Choose a profile photo</label>

        <input type="file" id="profilePhoto" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} disabled={uploading} />

        <p>JPG, PNG or WebP. Maximum 10 MB.</p>

        <button className="account-secondary" type="button" onClick={handlePhotoUpload} disabled={!selectedPhoto || uploading}>{uploading ? 'Uploading…' : 'Upload photo'}</button>

      </div>

      <form className="account-form" onSubmit={handleUpdate}>

        <label htmlFor="name">Full name<input id="name" type="text" name="name" autoComplete="name" required minLength={2} onChange={handleChange} value={formData.name} /></label>

        <label htmlFor="email">Email address<input id="email" type="email" readOnly value={formData.email} /><small>Your email address cannot be changed.</small></label>

        <button className="account-primary" type="submit" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save changes'}</button>

      </form>

      {profileError && <p className="account-error" role="alert">{profileError}</p>}

    </section>

  </div>;

}

export default EditProfile;

