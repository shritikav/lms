import User from "../models/userModel.js";
import Course from "../models/courseModel.js";



export const enrollCourse = async (req, res) => {
    try {
        console.log("🔥 ENROLL API HIT");
        console.log("Cookies:", req.cookies);
        console.log("UserId:", req.userId);
        console.log("Body:", req.body);

        const { courseId } = req.body;
        const userId = req.userId;

        if (!courseId) {
            return res.status(400).json({ message: "Course ID is required" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.creator.toString() === userId.toString()) {
            return res.status(400).json({ message: "You cannot enroll in your own course" });
        }

        // Check if already enrolled
        if (user.enrolledCourses.includes(courseId)) {
            return res.status(400).json({ message: "User is already enrolled in this course" });
        }

        // Add course to user's enrolledCourses
        user.enrolledCourses.push(courseId);
        await user.save();

        // Add user to course's enrolledStudents
        await Course.findByIdAndUpdate(courseId, {
            $addToSet: { enrolledStudents: userId }
        });

        const courseDetails = course.toObject();
        delete courseDetails.quiz;
        return res.status(200).json({ message: "Successfully enrolled in course", course: courseDetails });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Internal server error" });
    }
};
