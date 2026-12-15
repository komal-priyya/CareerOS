const express =require( "express");
const { getOpportunities, createOpportunity, updateOpportunity, deleteOpportunity, getMyOpportunities } =require ("../controllers/opportunityController.js");
const authMiddleware= require("../middlewares/authMiddleware")
const {
  discoverOpportunities,
} = require("../controllers/opportunityController");

const router = express.Router();

router.get("/",authMiddleware, getOpportunities);
router.post("/create",authMiddleware,createOpportunity)
router.patch("/:id", authMiddleware, updateOpportunity);
router.delete("/:id", authMiddleware, deleteOpportunity);
router.get("/mine", authMiddleware, getMyOpportunities);
router.get("/discover", discoverOpportunities);
module.exports=router;
