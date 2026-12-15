const express = require('express');
const router= express.Router();
const authorizeRoles = require('../middlewares/authorizeRoles');
const authMiddleware= require('../middlewares/authMiddleware.js')
const upload= require ('../middlewares/uploadMiddleware.js')



const {register,login,profile,logout,editProfile,uploadProfilePhoto} = require('../controllers/authController.js')

router.post('/register',register)
router.post('/login',login)
router.get('/profile',authMiddleware,profile)
router.post('/logout',logout)
router.patch('/profile', authMiddleware,editProfile)
router.patch("/profile/photo",authMiddleware,upload.single("profilePhoto"),uploadProfilePhoto);
router.get("/admin-test", authMiddleware, authorizeRoles("admin"), (_req, res) => {
    res.status(200).json({ success: true, message: "Welcome, Admin!" });
});
module.exports= router