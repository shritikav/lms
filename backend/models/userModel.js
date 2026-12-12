import mongoose from "mongoose";
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String
      
    },
    description: {
      type: String
    },
    role: {
      type: String,
      enum: ["educator", "student"],
      required: true
    },
    photoUrl: {
      type: String,
      default: ""
    },
    isGoogle: {
      type: Boolean,
      default: false
    },
    googleId: {
      type: String,
      index: true,
      sparse: true
    },
    enrolledCourses: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course'
    }],
    courseProgress: [{
      course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
      completedLectures: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' }],
      quizPassed: { type: Boolean, default: false },
      quizScore: { type: Number },
      quizTotal: { type: Number },
      quizPassedAt: { type: Date },
      completedAt: { type: Date }
    }],
    resetOtp:{
      type:String
    },
    otpExpires:{
      type:Date
    },
    isOtpVerifed:{
      type:Boolean,
      default:false
    }
    
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;
