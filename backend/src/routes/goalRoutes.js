const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const { listGoals, createGoal, updateGoal, deleteGoal } = require("../controllers/goalController");
const upload = require("../middlewares/uploadMiddleware");
const router = express.Router();

router.use(authMiddleware);
router.get("/", listGoals);
router.post("/", upload.array("resourceFiles", 10), createGoal);
router.patch("/:id", upload.array("resourceFiles", 10), updateGoal);
router.delete("/:id", deleteGoal);

module.exports = router;
