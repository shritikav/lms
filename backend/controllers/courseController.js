import Course from "../models/courseModel.js"
import Lecture from "../models/lectureModel.js"
import User from "../models/userModel.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"

// create Courses
export const createCourse = async (req, res) => {

    try {
        const { title, category } = req.body
        if (!title || !category) {
            return res.status(400).json({ message: "title and category is required" })
        }
        const course = await Course.create({
            title,
            category,
            creator: req.userId
        })

        return res.status(201).json(course)
    } catch (error) {
        return res.status(500).json({ message: `Failed to create course ${error}` })
    }

}

export const getPublishedCourses = async (req, res) => {
    try {
        const courses = await Course.find({ isPublished: true }).select("-quiz").populate("lectures reviews").lean()
        if (!courses) {
            return res.status(404).json({ message: "Course not found" })
        }

        // Public course listings may expose preview videos, but must not expose
        // the media URLs for lessons that require enrollment.
        for (const course of courses) {
            course.lectures = (course.lectures || []).map(lecture => {
                if (!lecture.isPreviewFree) {
                    const { videoUrl, ...lockedLecture } = lecture
                    return lockedLecture
                }
                return lecture
            })
        }

        return res.status(200).json(courses)

    } catch (error) {
        return res.status(500).json({ message: `Failed to get All  courses ${error}` })
    }
}

export const getCourseLectures = async (req, res) => {
    try {
        const course = await Course.findById(req.params.courseId).populate("lectures")
        if (!course) return res.status(404).json({ message: "Course not found" })

        const isCreator = course.creator.toString() === req.userId.toString()
        const isEnrolled = course.enrolledStudents.some(studentId => studentId.toString() === req.userId.toString())
        if (!isCreator && !isEnrolled) {
            return res.status(403).json({ message: "Enroll in this course to watch all lectures." })
        }

        return res.status(200).json({ lectures: course.lectures })
    } catch (error) {
        return res.status(500).json({ message: "Failed to load course lectures." })
    }
}


export const getCreatorCourses = async (req, res) => {
    try {
        const userId = req.userId
        const courses = await Course.find({ creator: userId }).select("-quiz")
        if (!courses) {
            return res.status(404).json({ message: "Course not found" })
        }
        return res.status(200).json(courses)

    } catch (error) {
        return res.status(500).json({ message: `Failed to get creator courses ${error}` })
    }
}

export const editCourse = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { title, subTitle, description, category, level, price, isPublished } = req.body;
        let course = await Course.findById(courseId).select("-quiz")
        if (!course) {
            return res.status(404).json({ message: "Course not found" })
        }
        if (course.creator.toString() !== req.userId.toString()) {
            return res.status(403).json({ message: "You can only edit your own courses" })
        }
        let thumbnail;
        if (req.file) {
            thumbnail = `${req.protocol}://${req.get('host')}/public/${req.file.filename}`
        }

        const updateData = { title, subTitle, description, category, level, price, isPublished, ...(thumbnail && { thumbnail }) }

        course = await Course.findByIdAndUpdate(courseId, updateData, { new: true }).select("-quiz")
        return res.status(201).json(course)
    } catch (error) {
        return res.status(500).json({ message: `Failed to update course ${error}` })
    }
}


export const getCourseById = async (req, res) => {
    try {
        const { courseId } = req.params
        let course = await Course.findById(courseId).select("-quiz")
        if (!course) {
            return res.status(404).json({ message: "Course not found" })
        }
        return res.status(200).json(course)

    } catch (error) {
        return res.status(500).json({ message: `Failed to get course ${error}` })
    }
}
export const removeCourse = async (req, res) => {
    try {
        const courseId = req.params.courseId;
        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        await course.deleteOne();
        return res.status(200).json({ message: "Course Removed Successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: `Failed to remove course ${error}` })
    }
};



//create lecture

export const createLecture = async (req, res) => {
    try {
        const { lectureTitle } = req.body
        const { courseId } = req.params

        if (!lectureTitle || !courseId) {
            return res.status(400).json({ message: "Lecture Title required" })
        }
        const lecture = await Lecture.create({ lectureTitle })
        const course = await Course.findById(courseId).select("-quiz")
        if (course) {
            course.lectures.push(lecture._id)

        }
        await course.populate("lectures")
        await course.save()
        return res.status(201).json({ lecture, course })

    } catch (error) {
        return res.status(500).json({ message: `Failed to Create Lecture ${error}` })
    }

}

export const getCourseLecture = async (req, res) => {
    try {
        const { courseId } = req.params
        const course = await Course.findById(courseId).select("-quiz")
        if (!course) {
            return res.status(404).json({ message: "Course not found" })
        }
        await course.populate("lectures")
        await course.save()
        return res.status(200).json(course)
    } catch (error) {
        return res.status(500).json({ message: `Failed to get Lectures ${error}` })
    }
}

export const editLecture = async (req, res) => {
    try {
        const { lectureId } = req.params
        const { isPreviewFree, lectureTitle } = req.body
        const lecture = await Lecture.findById(lectureId)
        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found" })
        }
        let videoUrl
        if (req.file) {
            videoUrl = await uploadOnCloudinary(req.file.path)
            if (!videoUrl) {
                return res.status(502).json({ message: "Video upload failed. Check the Cloudinary settings on the backend." })
            }
            lecture.videoUrl = videoUrl
        }
        if (lectureTitle) {
            lecture.lectureTitle = lectureTitle
        }
        lecture.isPreviewFree = isPreviewFree

        await lecture.save()
        return res.status(200).json(lecture)
    } catch (error) {
        return res.status(500).json({ message: `Failed to edit Lectures ${error}` })
    }

}

export const removeLecture = async (req, res) => {
    try {
        const { lectureId } = req.params
        const lecture = await Lecture.findByIdAndDelete(lectureId)
        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found" })
        }
        //remove the lecture from associated course

        await Course.updateOne(
            { lectures: lectureId },
            { $pull: { lectures: lectureId } }
        )
        return res.status(200).json({ message: "Lecture Remove Successfully" })
    }

    catch (error) {
        return res.status(500).json({ message: `Failed to remove Lectures ${error}` })
    }
}



//get Creator data


// controllers/userController.js

export const getCreatorById = async (req, res) => {
    try {
        const { userId } = req.body;

        const user = await User.findById(userId).select("-password"); // Exclude password

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error("Error fetching user by ID:", error);
        res.status(500).json({ message: "get Creator error" });
    }
};




