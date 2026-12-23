import express from "express";
import { findTechnicians, assignJob } from "../controllers/technician.controller.js";

const router = express.Router();

router.get("/find", findTechnicians);
router.post("/find", findTechnicians); 
router.patch("/assign", assignJob);


export default router;
