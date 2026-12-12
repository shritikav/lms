import express from "express"
import isAuth from "../middlewares/isAuth.js"
import authorize from "../middlewares/authorize.js"
import { completeLecture, getCourseProgress } from "../controllers/progressController.js"

const progressRouter = express.Router()

progressRouter.get("/:courseId", isAuth, authorize("student"), getCourseProgress)
progressRouter.post("/:courseId/lectures/:lectureId/complete", isAuth, authorize("student"), completeLecture)

export default progressRouter

