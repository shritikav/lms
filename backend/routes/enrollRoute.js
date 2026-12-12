import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { enrollCourse } from "../controllers/enrollController.js";

const enrollRouter = express.Router();

enrollRouter.post("/", isAuth, enrollCourse);

export default enrollRouter;
