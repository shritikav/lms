import Course from "../models/courseModel.js"
import User from "../models/userModel.js"
import { buildCertificatePdf } from "../utils/certificatePdf.js"

export const downloadCertificate = async (req, res) => {
    try {
        const { courseId } = req.params
        const [course, user] = await Promise.all([
            Course.findOne({ _id: courseId, enrolledStudents: req.userId }).select("title lectures"),
            User.findById(req.userId).select("name courseProgress")
        ])
        if (!course || !user) return res.status(404).json({ message: "Course not found or you are not enrolled in it." })

        const progress = user.courseProgress.find(item => item.course.toString() === courseId.toString())
        const completedIds = new Set((progress?.completedLectures || []).map(id => id.toString()))
        const allLecturesCompleted = course.lectures.length > 0 && course.lectures.every(id => completedIds.has(id.toString()))
        if (!allLecturesCompleted || !progress?.quizPassed) {
            return res.status(403).json({ message: "Complete every lecture and pass the course quiz before downloading your certificate." })
        }

        const issuedOn = progress.quizPassedAt || progress.completedAt || new Date()
        const pdf = buildCertificatePdf({
            studentName: user.name,
            courseTitle: course.title,
            issueDate: issuedOn.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
        })
        const safeTitle = course.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "course"
        res.setHeader("Content-Type", "application/pdf")
        res.setHeader("Content-Disposition", `attachment; filename="${safeTitle}-certificate.pdf"`)
        return res.status(200).send(pdf)
    } catch (error) {
        console.error("Certificate download error:", error)
        return res.status(500).json({ message: "Could not generate the certificate." })
    }
}

