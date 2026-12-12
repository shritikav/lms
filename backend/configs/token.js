 import jwt from "jsonwebtoken"
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key_change_in_production"
export const genToken= async(userId)=>{
try {
   let token= jwt.sign({userId} , JWT_SECRET , {expiresIn:"7d"})
   return token
} catch (error) {
    console.log("token error")
}


}
