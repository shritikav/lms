import Course from "../models/courseModel.js"
import User from "../models/userModel.js"

const getStudentCourse = async (courseId, userId) => {
    const course = await Course.findOne({ _id: courseId, enrolledStudents: userId }).select("title lectures quiz")
    if (!course) return { error: { status: 404, message: "Course not found or you are not enrolled in it." } }
    return { course }
}

const findProgress = (user, courseId) => user.courseProgress.find(item => item.course.toString() === courseId.toString())

const getProgressPayload = (course, progress) => {
    const completedIds = (progress?.completedLectures || []).map(id => id.toString())
    const lectures = course.lectures.map(lectureId => ({
        id: lectureId.toString(),
        completed: completedIds.includes(lectureId.toString())
    }))
    return {
        courseTitle: course.title,
        lectures,
        completedLectureIds: completedIds,
        allLecturesCompleted: lectures.length > 0 && lectures.every(lecture => lecture.completed),
        quizPassed: Boolean(progress?.quizPassed),
        quizScore: progress?.quizScore ?? null,
        quizTotal: progress?.quizTotal ?? null,
        completedAt: progress?.completedAt ?? null
    }
}

export const getCourseProgress = async (req, res) => {
    try {
        const result = await getStudentCourse(req.params.courseId, req.userId)
        if (result.error) return res.status(result.error.status).json({ message: result.error.message })
        const user = await User.findById(req.userId).select("courseProgress")
        if (!user) return res.status(404).json({ message: "Student account not found." })
        return res.status(200).json(getProgressPayload(result.course, findProgress(user, req.params.courseId)))
    } catch (error) {
        console.error("Course progress fetch error:", error)
        return res.status(500).json({ message: "Could not load course progress." })
    }
}

export const completeLecture = async (req, res) => {
    try {
        const { courseId, lectureId } = req.params
        const result = await getStudentCourse(courseId, req.userId)
        if (result.error) return res.status(result.error.status).json({ message: result.error.message })
        const lectureBelongsToCourse = result.course.lectures.some(id => id.toString() === lectureId)
        if (!lectureBelongsToCourse) return res.status(404).json({ message: "Lecture not found in this course." })

        const user = await User.findById(req.userId)
        if (!user) return res.status(404).json({ message: "Student account not found." })
        let progress = findProgress(user, courseId)
        if (!progress) {
            user.courseProgress.push({ course: courseId, completedLectures: [lectureId] })
            progress = user.courseProgress[user.courseProgress.length - 1]
        } else if (!progress.completedLectures.some(id => id.toString() === lectureId)) {
            progress.completedLectures.push(lectureId)
        }

        const completedIds = new Set(progress.completedLectures.map(id => id.toString()))
        const allLecturesCompleted = result.course.lectures.length > 0 && result.course.lectures.every(id => completedIds.has(id.toString()))
        if (allLecturesCompleted && !progress.completedAt) progress.completedAt = new Date()
        await user.save()
        return res.status(200).json(getProgressPayload(result.course, progress))
    } catch (error) {
        console.error("Lecture completion error:", error)
        return res.status(500).json({ message: "Could not save lecture completion." })
    }
}

