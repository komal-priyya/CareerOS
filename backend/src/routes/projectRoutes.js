const express = require("express");
const auth = require("../middlewares/authMiddleware");
const upload = require("../middlewares/uploadMiddleware");
const { list, create, update, remove, searchUsers, share, unshare } = require("../controllers/projectController");
const router = express.Router();

router.use(auth);
router.get("/", list);
router.get("/users/search", searchUsers);
router.post("/:id/share", share);
router.delete("/:id/share/:userId", unshare);
router.post("/", upload.array("resourceFiles", 10), create);
router.patch("/:id", upload.array("resourceFiles", 10), update);
router.delete("/:id", remove);

module.exports = router;
