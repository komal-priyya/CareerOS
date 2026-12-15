const express = require('express')
const router= express.Router()

const authMiddleware= require('../middlewares/authMiddleware')
const upload = require('../middlewares/uploadMiddleware')


const {createTask,getAllTasks,deleteTask,updateTask}= require('../controllers/TaskController')
router.post('/create',authMiddleware,upload.array('resourceFiles', 10),createTask)
router.get('/getallTasks',authMiddleware,getAllTasks)
router.delete('/:id',authMiddleware,deleteTask)
router.patch("/:id",authMiddleware,upload.array('resourceFiles', 10),updateTask)
module.exports= router
