const express = require('express');
const router= express.Router();
const authMiddleware= require('../middlewares/authMiddleware.js')
const authorizeRoles = require('../middlewares/authorizeRoles.js');

const {register,login,profile} = require('../controllers/authController.js')

router.post('/register',register)
router.post('/login',login)
router.get('/profile',authMiddleware,profile)
router.get('/admin-test', authMiddleware, authorizeRoles('admin'), (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome, Admin!"
    });
});

module.exports= router