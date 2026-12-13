const express = require('express')
const User = require('../models/UserModel')
const AuditLog = require("../models/AuditLog");
const bcrypt= require('bcrypt')
const generateToken = require('../utils/generateToken')

const createAuditLog = async (userId, email, action, status, req) => {
    try {
        await AuditLog.create({
            userId: userId || null,
            email: email || null,
            action,
            status,
            ipAddress: req.ip
        });
    } catch (error) {
        console.error("Audit logging failed:", error.message);
    }
};

// validate password
    const validatePassword = (password) =>{
        if(typeof password !== "string"){
            return "Password must be text";
        }
        if(password.length <8){
             return "Password must contain at least 8 characters";
        }
        if(Buffer.byteLength(password,"utf8")>72)
{
     return "Password must not exceed 72 bytes";
}   

if(!/[A-Z]/.test(password)){
    return "Password must contain at least one uppercase letter"
}
if(!/[a-z]/.test(password)){
    return  "Password must contain at least one lowercase letter"
}
if(!/[0-9]/.test(password)){
return "Password must contain at least one number"
}
if(!/[!@#$%^&*]/.test(password)){
 return    "Password must contain at least one special character"

}
return null;
    }
// Register----

// Register
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        // Check that all fields have valid basic types and values
        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        // Normalize the email for consistent account lookup
        const normalizedEmail = email.trim().toLowerCase();

        // Validate password strength
        const passwordError = validatePassword(password);

        if (passwordError) {
            return res.status(400).json({
                success: false,
                message: passwordError
            });
        }

        // Check whether the account already exists
        const userExists = await User.findOne({
            email: normalizedEmail
        });

        if (userExists) {
            return res.status(409).json({
                success: false,
                message: "User already exists"
            });
        }

        // Hash the password before storing it
        const hashedPassword = await bcrypt.hash(password, 10);

       const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "student"
});
await createAuditLog(
    user._id,
    user.email,
    "USER_REGISTERED",
    "success",
    req
);

        // Generate the authentication token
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
});

    } catch (error) {
        console.error("Registration failed:", error);

        return res.status(500).json({
            success: false,
            message: "User could not be created"
        });
    }
};
//Login


// Login
const login = async (req, res) => {
    try {
        // Safely read the request body
        const { email, password } = req.body || {};

        // Validate the input fields
        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Normalize email the same way as registration
        const normalizedEmail = email.trim().toLowerCase();

        // Find the account
        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
    await createAuditLog(
        null,
        normalizedEmail,
        "USER_LOGIN",
        "failure",
        req
    );

    return res.status(401).json({
        success: false,
        message: "Invalid email or password"
    });
}

        // Compare the entered password with the stored password hash
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

  if (!isMatch) {
    await createAuditLog(
        user._id,
        user.email,
        "USER_LOGIN",
        "failure",
        req
    );

    return res.status(401).json({
        success: false,
        message: "Invalid email or password"
    });
}
await createAuditLog(
    user._id,
    user.email,
    "USER_LOGIN",
    "success",
    req
);

        // Generate the authentication token after successful login
        generateToken(user, res);

        return res.status(200).json({
            success: true,
            message: "Login successful"
        });

    } catch (error) {
        // Keep internal error details in the server logs
        console.error("Login failed:", error);

        // Do not expose internal error details to the client
        return res.status(500).json({
            success: false,
            message: "Login could not be completed"
        });
    }
};
    // Get the logged-in user's profile
const profile = async (req, res) => {
    try {
        // The authentication middleware should set req.user
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        return res.status(200).json({
            success: true,
data: {
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role
}
        });

    } catch (error) {
        console.error("Profile request failed:", error);

        return res.status(500).json({
            success: false,
            message: "Profile could not be retrieved"
        });
    }
};

// Export the controller functions for authRoutes.js
module.exports = {
    register,
    login,
    profile
};