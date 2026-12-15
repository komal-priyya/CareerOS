const User = require('../models/UserModel')
const bcrypt = require('bcrypt')
const generateToken = require('../utils/generateToken')
const fs= require("fs/promises");

const AuditLog = require('../models/AuditLog');
const createAuditLog = async (userId, email, action, status, req) => {
    try {
        await AuditLog.create({ userId: userId || null, email, action, status, ipAddress: req.ip });
    } catch {
        console.error('Audit logging failed');
    }
};
// validate password
const validatePassword = (password) => {
    if (typeof password !== "string") {
        return "Password must be text";
    }
    if (password.length < 8) {
        return "Password must contain at least 8 characters";
    }
    if (Buffer.byteLength(password, "utf8") > 72) {
        return "Password must not exceed 72 bytes";
    }

    if (!/[A-Z]/.test(password)) {
        return "Password must contain at least one uppercase letter"
    }
    if (!/[a-z]/.test(password)) {
        return "Password must contain at least one lowercase letter"
    }
    if (!/[0-9]/.test(password)) {
        return "Password must contain at least one number"
    }
    if (!/[!@#$%^&*]/.test(password)) {
        return "Password must contain at least one special character"

    }
    return null;
}
// Register----

const register = async (req, res) => {
    try {

        const { name, email, password } = req.body || {}

        if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            })
        }

        const normalizedEmail = email.trim().toLowerCase();

        const passwordError = validatePassword(password);

        if (passwordError) {
            return res.status(400).json({
                success: false,
                message: passwordError
            })
        }
        const userExists = await User.findOne({ email: normalizedEmail })
        if (userExists) {
            return res.status(409).json({
                success: false,
                message: "User already Exists"
            });
        }

        const hashedpassword = await bcrypt.hash(password, 10)
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedpassword,
            role: "student",
        });
        await createAuditLog(user._id, user.email, "USER_REGISTERED", "success", req);
        generateToken(user, res);


        return res.status(201).json({
            success: true,
            message: "User created",
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })


    } catch (error) {
        console.error(error)
        return res.status(500).json({

            success: false,
            message: "User could not be created"
        });
    }
}

//Login
const login = async (req, res) => {

    try {


        const { email, password } = req.body || {};

        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "All Fields are required"
            })
        }
        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({ email: normalizedEmail }).select("+password");
        if (!user) {
            await createAuditLog(null, normalizedEmail, "USER_LOGIN", "failure", req);
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        const isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            await createAuditLog(user._id, user.email, "USER_LOGIN", "failure", req);
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        await createAuditLog(user._id, user.email, "USER_LOGIN", "success", req);
        generateToken(user, res)
        return res.status(200).json({
            success: true,
            message: "Login successfull"
        })

    }
    catch (error) {
        console.error("Login failed")
        return res.status(500).json({
            success: false,
            message: "Login could not be completed"
        })
    }
}
const logout = async (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
    })
    return res.status(200).json({
        success: true,
        message: "Logout successful"

    });
};
// getprofile
const profile = async (req, res) => {
    try {

            const userId = req.user.id;

    const user = await User.findById(userId).select("-password");

if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

        return res.status(200).json({
            success: true,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                  profilePicture: user.profilePicture || user.profilePhoto || ""
            }


        })
    } catch (error) {
        console.error(error)
        return res.status(400).json({
            success: false,
            message: error.message
        })
    }
}

const editProfile = async (req,res)=>{


    try{
const userID= req.user.id
        const {name} = req.body


        if(typeof name !== "string" || name.trim().length <2 ){
            return res.status(400).json({
                 success:false,
                 message:"Name must contain at least 2 characters"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            userID,
            {$set:{name:name.trim()

            }},
            {
                new:true,
                runValidators:true,
            }

        ).select("-password")
        
if(!updatedUser){
    return res.status(200).json({
        success:false,
        message:"user not found"
    })
}

return res.status(200).json({
    success:true,
    message:"Profile updated successfully",
    data:{
        id:updatedUser._id,
        name:updatedUser.name,
        email:updatedUser.email

    }
})

    }catch(error){
console.error(error)
return res.status(500).json({
    success:false,
    message:"something went wrong while updating profile"
})
    }


}

const uploadProfilePhoto = async (req,res)=>{

   
    try{
         const userId = req.user.id
        if(!req.file){
return res.status(400).json({
    success:false,
    message:"Please upload a profile photo"
});
        }


const profilePicture= `/uploads/${req.file.filename}`;
const updatedUser= await User.findByIdAndUpdate(
    userId,{
        $set:{profilePicture

        }
    },
    {
        new:true,
        runValidators:true
    }

).select("-password");


if(!updatedUser){
    await fs.unlink(req.file.path).catch(()=>{})

    return res.status(404).json({
    success:false,
    message:"User not found"
    })
}
return res.status(200).json({
    success:true,
    message:"Profile photo uploaded successfully",
    data:{
        id:updatedUser._id,
        name:updatedUser.name,
        email:updatedUser.email,
        profilePicture:
        updatedUser.profilePicture
    }
})

        
    }catch(error){
         console.error("Profile photo upload error :" ,error)
          if(req.file){
    await fs.unlink(req.file.path).catch(()=>{})
        }
         return res.status(500).json({
              success:false,
         message:"Failed to update profile photo"  
         })
        
        
}

}
module.exports = { register, login, logout, profile ,editProfile,uploadProfilePhoto}